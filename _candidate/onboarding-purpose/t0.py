from h import *
def f(pg,st,errs):
    pg.goto(BASE+'/join'); pg.wait_for_timeout(5000)
    print(pg.url); print(pg.inner_text('body')[:600]); pg.screenshot(path='/tmp/onbwork/s0.png')
st,e=run(f); print(e[:3]); print([r for r in st['reqs']][:8])
