# Negative control: the same scenarios on the LEGACY server functions (no migration). Each FAIL line is a defect the v2 contract removes.
import sys,uuid; sys.argv=['x']
exec(open('sqltest.py').read().split('def main():')[0])
c=fresh(mig=False); adm=setup(c); s,cu=sess(UA)
q(cu,"select public.ride_car_class_request_create('comfort',null,'original')"); r0=pend(adm)[0]
q(cu,"select public.ride_car_class_request_create('comfort',null,'independent edit')")        # another client edits
q(cu,"select public.ride_car_class_request_create('comfort',null,'my stale edit')")           # my edit, based on the old row
ck('L1 stale edit must not overwrite the independent edit',pend(adm)[0][2]=='independent edit',pend(adm)[0][2])
before=pend(adm)[0][1]; q(cu,"select public.ride_car_class_request_create('comfort',null,'my stale edit')")
ck('L2 a retry of an already-applied edit must not bump the revision again',pend(adm)[0][1]==before,(before,pend(adm)[0][1]))
adm.execute("update public.ride_vehicles set id=%s where id=%s",(VB,VA)); q(cu,"select public.ride_car_class_request_create('van',null,'meant for car A')")
ck('L3 a request meant for car A must not be written for car B',pend(adm,VB)==[],pend(adm,VB))
f=[n for n,o in R if not o]; print('LEGACY CONTROL: %d of %d checks fail (expected: all 3)'%(len(f),len(R)))
