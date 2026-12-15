import sys; sys.path.insert(0,'/tmp/v8w'); sys.path.insert(0,'/tmp/v7w'); sys.path.insert(0,'/tmp/v6w'); sys.path.insert(0,'/tmp/v11w')
import t_v8, t_v11
orig=t_v8.routes8
def r(ctx,st):
    orig(ctx,st); st['status']['location']='Medellín'; t_v11.prof_route11(ctx,st)
t_v8.routes8=r
for lang in('en','es'): t_v8.S(t_v8.H_handoff,lang)
print('SUMMARY',sum(t_v8.res),len(t_v8.res))
