import sys,json,itertools
from h import *
ST={'is_required':False,'is_complete':True,'full_name':'Fraser Lee','phone':'+17705521868','location':'Medellin'}
J="""()=>{
const tb=document.querySelector('header.ow-reveal');const tbb=tb?tb.getBoundingClientRect().bottom:0;
const rows=[];
for(const e of document.querySelectorAll('.ow-follow-chrome.sticky')){const c=getComputedStyle(e);if(c.position!=='sticky')continue;
 const r=e.getBoundingClientRect();
 const cl=e.style.position;const tr=e.style.transition;e.style.transition='none';e.style.position='relative';e.style.top='0px';const n=e.getBoundingClientRect();e.style.position=cl;e.style.top='';e.style.transition=tr;
 const nx=e.nextElementSibling;const nxt=nx?nx.getBoundingClientRect().top:null;
 const al=[];const s=c.backgroundColor+' '+c.backgroundImage;
 for(const m of s.matchAll(/(?:rgba?|color)\\(([^)]*)\\)/g)){const p=m[1].split('/');al.push(p.length>1?parseFloat(p[1]):(m[0].startsWith('rgba')&&m[1].split(',').length>3?parseFloat(m[1].split(',')[3]):1))}
 const hasImg=c.backgroundImage!=='none';
 const alpha=hasImg?Math.min(...[...c.backgroundImage.matchAll(/(?:rgba?|color)\\(([^)]*)\\)/g)].map(m=>{const p=m[1].split('/');return p.length>1?parseFloat(p[1]):(m[1].split(',').length>3?parseFloat(m[1].split(',')[3]):1)})):(al.length?al[0]:1);
 rows.push({cls:(e.className+'').slice(0,40),top:r.top,bottom:r.bottom,h:r.height,cstop:parseFloat(c.top),shift:r.top-n.top,nxt,alpha,tbb});
}
return {sy:scrollY,rows}}"""
def check(vp,dark,lang):
    out=[]
    def f(pg,st,errs):
        pg.goto(BASE+'/events/events?create=1'); pg.wait_for_timeout(5000)
        a=pg.evaluate(J)
        if not a['rows']: out.append('NO STICKY BAR FOUND'); return
        for r in a['rows']:
            if abs(r['shift'])>2: out.append('T1 bar pushed %.0fpx off its flow slot (overlaps content below)'%r['shift'])
            if r['nxt'] is not None and r['nxt']<r['bottom']-1: out.append('T1b first content block starts %.0fpx under bar'%(r['bottom']-r['nxt']))
            if r['alpha']<0.99: out.append('T3 bar background alpha %.2f (text shows through)'%r['alpha'])
        for y in (300,700):
            pg.evaluate("y=>scrollTo(0,y)",y); pg.wait_for_timeout(900)
            b=pg.evaluate(J)
            for r in b['rows']:
                if abs(r['top']-r['cstop'])>2 and r['top']<r['cstop']-2: out.append('T2 bar not stuck at y=%d: top %.0f vs %.0f'%(y,r['top'],r['cstop']))
                if r['top']<r['tbb']-1: out.append('T4 bar overlaps TopBar at y=%d (top %.0f < %.0f)'%(y,r['top'],r['tbb']))
    run(f,lang=lang,dark=dark,status=ST,vp=vp)
    return sorted(set(out))
if __name__=='__main__':
    res={}
    bad=0
    for vp in [(390,844),(375,667)]:
        for dark in (False,True):
            for lang in ('en','es'):
                k='%dx%d %s %s'%(vp[0],vp[1],'dark' if dark else 'light',lang)
                o=check(vp,dark,lang); res[k]=o; bad+=bool(o)
                print(k,'PASS' if not o else 'FAIL',o,flush=True)
    print('cases failing',bad,'of',len(res)); json.dump(res,open('hostile_%s.json'%sys.argv[1],'w'))
    sys.exit(1 if bad else 0)
