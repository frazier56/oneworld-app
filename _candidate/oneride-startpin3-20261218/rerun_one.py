import sys,os
sys.argv=[sys.argv[0],'/tmp/pin2']
os.environ['PORT']='8936'
exec(open(''+__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/harness_clock.py').read())
def box(pg,sel):
    return pg.evaluate("(s)=>{const e=document.querySelector(s);if(!e)return null;const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,r:r.right}}",sel)
def snap(pg,o):
    o['card']=box(pg,'[data-ow="ride-start-pin"]'); o['val']=box(pg,'[data-ow="ride-start-pin-value"]')
for w,loc,dark in ((390,'es-CO',False),):
    o=run('rider','ok','old',w,loc,dark,'booked',snap); tag=f'rider {w} {loc} light (re-run alone)'
    ck(f'{tag}: PIN card shows 4821',('4821' in o['body']) and not o['errs'],o['errs'])
    ck(f'{tag}: card inside the screen, no sideways overflow',o['card'] is not None and o['card']['x']>=0 and o['card']['r']<=w+0.5 and not o['overflow'],(o['card'],o['overflow']))
    ck(f'{tag}: PIN is one line and readable size',o['val'] is not None and o['val']['h']<60,o['val'])
    ck(f'{tag}: copy in the right language','Su PIN de inicio' in o['body'],o['body'][:200])
print(f'{ok} pass {bad} fail'); sys.exit(1 if bad else 0)
