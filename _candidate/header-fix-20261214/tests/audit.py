import sys,json,os
from h import *
ST={'is_required':False,'is_complete':True,'full_name':'Fraser Lee','phone':'+17705521868','location':'Medellin'}
COMMON='alerts messages settings profile'.split()
R={'/events':'events hosts tickets calendar pricing plans payout'.split()+COMMON+['events?create=1'],
'/jobs':'jobs qr find calendar plans reviews wallet payout money'.split()+COMMON,
'/rentals':'agents list saved ideal-home compare compare/saved renter host-profile documents dashboard properties calendar plans requests payout'.split()+COMMON,
'/sales':'agents list documents dashboard properties plans requests saved ideal-home compare seller buyer'.split()+COMMON,
'/agent':'deals partner ask roster calendar'.split()+COMMON,
'/business':'setup money customers overview services leads voice pipeline results businesses'.split()+COMMON,
'/pay':'dashboard setup activity charge send person in-person closeout catalog staff devices money'.split()+COMMON,
'/rides':'drivers request vehicle history money payout'.split()+COMMON}
ROUTES=['/feed','/profile','/onescore','/social','/plans']
for k,v in R.items():
    ROUTES+=[k+'/'+x for x in v]
J="""()=>{
const vh=innerHeight;const tb=document.querySelector('header.ow-reveal,header');const tbb=tb?Math.round(tb.getBoundingClientRect().bottom):0;
const out=[];
for(const e of document.querySelectorAll('*')){const c=getComputedStyle(e);if(c.position!=='sticky'||c.top==='auto')continue;if(e.closest('header.ow-reveal,nav'))continue;
 const r=e.getBoundingClientRect();if(r.height<20||r.width<100)continue;
 const cl=e.style.position;const tr=e.style.transition;e.style.transition='none';e.style.position='relative';e.style.top='0px';const n=e.getBoundingClientRect();e.style.position=cl;e.style.top='';e.style.transition=tr;
 let anc=[];let p=e.parentElement;while(p&&p!==document.documentElement&&p!==document.body){const q=getComputedStyle(p);if(q.overflowX!=='visible'||q.overflowY!=='visible'){anc.push((p.className+'').slice(0,40)+' '+q.overflowX+'/'+q.overflowY)}p=p.parentElement}
 const bg=c.backgroundColor+'|'+c.backgroundImage.slice(0,120);
 const al=[...bg.matchAll(/rgba?\\(([^)]*)\\)/g)].map(m=>{const a=m[1].split(/[ ,\\/]+/).filter(Boolean);return a.length>=4?parseFloat(a[3]):1});
 out.push({cls:(e.className+'').slice(0,70),top:Math.round(r.top),h:Math.round(r.height),cstop:c.top,shift:Math.round(r.top-n.top),anc,alpha:al.length?Math.min(...al):null,blur:c.backdropFilter});
}
return {tbb,sy:Math.round(scrollY),sh:document.documentElement.scrollHeight,vh,st:out}}"""
def main(shard,n,vp,dark,lang,tag,routes):
    res=[]
    def f(pg,st,errs):
        for i,rt in enumerate(routes):
            if i%n!=shard: continue
            try:
                pg.goto(BASE+rt); pg.wait_for_timeout(3500)
                a=pg.evaluate(J)
                pg.evaluate("()=>scrollTo(0,Math.min(400,document.documentElement.scrollHeight-innerHeight))"); pg.wait_for_timeout(900)
                b=pg.evaluate(J)
                res.append({'route':rt,'a':a,'b':b})
                if a['st']:
                    fn='shots/%s_%s.png'%(tag,rt.strip('/').replace('/','_').replace('?','_').replace('=',''))
                    pg.screenshot(path=fn+'.mid.png'); pg.evaluate("()=>scrollTo(0,0)"); pg.wait_for_timeout(500); pg.screenshot(path=fn+'.top.png')
            except Exception as ex: res.append({'route':rt,'err':str(ex)[:100]})
    run(f,lang=lang,dark=dark,status=ST,vp=vp)
    json.dump(res,open('audit_%s_%d.json'%(tag,shard),'w'))
if __name__=='__main__':
    shard,n,w,hh,dark,lang,tag=sys.argv[1:8]
    only=sys.argv[8].split(',') if len(sys.argv)>8 else ROUTES
    main(int(shard),int(n),(int(w),int(hh)),dark=='1',lang,tag,only)
