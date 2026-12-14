import sys
OLD,NEW,ENT_IN,ENT_OUT=sys.argv[1:5]
e=open(ENT_IN).read();o=open(OLD).read();n=open(NEW).read()
assert e.count(o)==1
e=e.replace(o,n)
# guided About step: always finish with the verified read-back (not only when a category write or pre-read was pending)
a='if(obzQ.__catT||obzQ.__catX||obzQ.__catV){const obzK=await owPCSave(y.current,{job_title:obzP.job,'
assert e.count(a)==1
e=e.replace(a,'{const obzK=await owPCSave(y.current,{job_title:obzP.job,')
open(ENT_OUT,'w').write(e)
