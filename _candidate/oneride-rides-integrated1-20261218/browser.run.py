import sys,os,re,json,threading,http.server,socketserver,functools
from playwright.sync_api import sync_playwright
W='/tmp/c3e/w';M='/tmp/c3e/pw/srv';os.makedirs(M,exist_ok=True)
idx=open(W+'/index-WguBc3sX.js').read();pn=re.search(r'PlacesAny-[A-Za-z0-9_-]+\.js',idx).group(0)
import shutil
for f in ['react.js','react-dom.js','app.css']:shutil.copy('/tmp/c3d/pw/'+f,M+'/'+f)
shutil.copy(W+'/'+pn,M+'/'+pn)
open(M+'/index-DpAwH6VP.js','w').write('''const R=window.React,D=window.ReactDOM;const jsx=(t,p,k)=>R.createElement(t,k===undefined?p:{...p,key:k});
export const a=R,j={jsx,jsxs:jsx,Fragment:R.Fragment},d=D,W=(e,en,es)=>e==="es"?es:en,b=()=>({lang:window.__lang}),bN=async()=>window.__google,bw=()=>null,bX="K";''')
mock=open('/tmp/c3e/w/_candidate/oneride-rides-integrated1-20261218/search.test.mjs').read()
a=mock.index('const MED=');b=mock.index('// ---------- mount')
js=mock[a:b].replace('let calls=[],delay=0;','let calls=[],delay=window.__delay||0;')
js=js.replace('globalThis.__google=','window.__google=')
open(M+'/mock.js','w').write(js)
H=('''<!doctype html><html><head><meta name=viewport content="width=device-width"><link rel=stylesheet href=app.css></head><body class="bg-white dark:bg-[#0B0F1A]"><div id=r style="padding:12px"></div>
<script src=react.js></script><script src=react-dom.js></script>
<script type=module>
const q=new URLSearchParams(location.search);window.__lang=q.get('lang')||'en';if(q.get('dark')==='1')document.documentElement.classList.add('dark');
await import('/mock.js');
const {P}=await import('/'+''+pn+'');
const h=React.createElement;function App(){const[v,setV]=React.useState('');return h('div',{className:'mx-auto max-w-md'},h('p',{className:'text-sm mb-2 text-ink dark:text-white'},'Pickup: Medellín'),h(P,{value:v,onChange:setV,variant:'any',countries:['co'],bias:'Medellín, Colombia',id:'t',ariaLabel:'Drop-off',placeholder:q.get('lang')==='es'?'¿A dónde va?':'Where to?',className:'w-full rounded-xl border border-ink/20 bg-white dark:bg-[#111827] dark:text-white px-3 py-3 text-base',scope:'u1'}))}
ReactDOM.createRoot(document.getElementById('r')).render(h(App));window.__ready=1;
</script></body></html>''').replace("'+pn+'",pn);open(M+'/index.html','w').write(H)

W2='/tmp/c3e/w';idx2=open(W2+'/index-WguBc3sX.js').read();rdn=re.search(r'RideDetail-[A-Za-z0-9_-]+\.js',idx2).group(0);S=open(W2+'/'+rdn).read()
lt=S[S.index('function lt({ride:e,me:o'):S.index('function ut(e,o)')]
open(M+'/driver.html','w').write('''<!doctype html><html><head><meta charset=utf-8><meta name=viewport content="width=device-width"><link rel=stylesheet href=app.css></head><body class="bg-white dark:bg-[#0B0F1A]"><div id=r style="padding:12px" class="text-ink dark:text-white"></div><script src=react.js></script><script src=react-dom.js></script><script>
const q=new URLSearchParams(location.search),lang=q.get('lang')||'en';if(q.get('dark')==='1')document.documentElement.classList.add('dark');
const m=React,jsx=(t,p,k)=>React.createElement(t,k===undefined?p:{...p,key:k}),a={jsx,jsxs:jsx,Fragment:React.Fragment},t=(l,en,es)=>l==='es'?es:en,c=(l,en,es,ar)=>(l==='es'?es:en).replace('{0}',ar&&ar[0]),re=()=>null,ce=()=>null,se=({value,onChange,ariaLabel})=>React.createElement('input',{value,'aria-label':ariaLabel,className:'w-full rounded-xl border border-ink/20 px-3 py-2 dark:bg-[#111827]',onChange:e=>onChange(e.target.value)});
'''+lt.replace('\\','\\\\')+'''
ReactDOM.createRoot(document.getElementById('r')).render(React.createElement(lt,{ride:{id:'r',status:'open',price_mode:'offer',offer_amount:100000,currency:'COP',driver_amount:q.get('da')?+q.get('da'):undefined},me:{state:'sent',driver_id:'d'},money:n=>'COP '+n,lang,busy:false,open:true,riderName:'Ana',trip:null,route:null,report:null,onAccept(){},onQuote(){},onDecline(){},onCancelBooked(){}}));window.__ready=1;</script></body></html>''')
class Q(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k):super().__init__(*a,directory=M,**k)
    def log_message(s,*a):pass
    def end_headers(s):s.send_header('Cache-Control','no-store');super().end_headers()
srv=socketserver.TCPServer(('127.0.0.1',0),Q);port=srv.server_address[1];threading.Thread(target=srv.serve_forever,daemon=True).start()
fails=[];out='/tmp/c3d/pw/shots';os.makedirs(out,exist_ok=True)
with sync_playwright() as p:
    br=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    for wd in (320,360,390):
        for lang in ('en','es'):
            for dark in (0,1):
                pg=br.new_page(viewport={'width':wd,'height':640});errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
                pg.add_init_script('window.__delay=140')
                pg.goto(f'http://127.0.0.1:{port}/?lang={lang}&dark={dark}');pg.wait_for_function('window.__ready===1',timeout=8000)
                inp=pg.locator('input');inp.click();inp.type('Extremebungee',delay=25)
                want='Searching wider' if lang=='en' else 'Buscando más lejos'
                try:pg.wait_for_function("w=>{const e=document.querySelector('[role=status]');return !!e&&e.textContent.startsWith(w)}",arg=want,timeout=3000,polling=20);seen=True
                except Exception as ex:seen=False;print("EX",str(ex)[:200])
                tag=f'{lang}_{"dark" if dark else "light"}_{wd}'
                if seen:pg.screenshot(path=f'{out}/wider_{tag}.png')
                try:pg.wait_for_selector('[role=option]',timeout=5000)
                except Exception:fails.append('no options '+tag)
                pg.wait_for_timeout(200);pg.screenshot(path=f'{out}/list_{tag}.png')
                t=pg.locator('[role=option]').first.inner_text() if pg.locator('[role=option]').count() else ''
                ov=pg.evaluate('document.documentElement.scrollWidth>window.innerWidth+1')
                box=pg.evaluate("(()=>{const o=document.querySelector('[role=listbox]');if(!o)return null;const r=o.getBoundingClientRect();return [r.left,r.right,innerWidth]})()")
                n=pg.locator('[role=option]').count()
                if not seen:fails.append('no wider note '+tag)
                if 'Bungee Extremo' not in t or 'Guatap' not in t:fails.append('first row '+tag+' '+t)
                if 'Las Palmas' in pg.locator('[role=listbox]').inner_text():fails.append('junk '+tag)
                if ov:fails.append('h-overflow '+tag)
                if box and (box[0]<-0.5 or box[1]>box[2]+0.5):fails.append('listbox off-screen '+tag+str(box))
                if errs:fails.append('pageerror '+tag+str(errs)[:120])
                print(tag,'rows',n,'wider',seen,t.replace('\n',' | ')[:60])
                pg.close()
    for wd in (320,360,390):
        for lang in ('en','es'):
            for dark in (0,1):
                for da in ('','80000'):
                    pg=br.new_page(viewport={'width':wd,'height':640});errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
                    pg.goto(f'http://127.0.0.1:{port}/driver.html?lang={lang}&dark={dark}'+(f'&da={da}' if da else ''));pg.wait_for_function('window.__ready===1',timeout=8000)
                    tag=f'drv_{lang}_{"dark" if dark else "light"}_{wd}_{"da" if da else "noda"}'
                    pg.screenshot(path=f'{out}/{tag}.png')
                    st=pg.evaluate("(()=>{const i=document.querySelector('input'),b=[...document.querySelectorAll('button')],n=document.querySelector('[data-ow=driver-payout-note]');return {v:i&&i.value,dis:b[0]&&b[0].disabled,note:n&&n.textContent,ov:document.documentElement.scrollWidth>innerWidth+1,txt:document.body.innerText}})()")
                    if st['v']!='':fails.append('counter prefilled '+tag)
                    if bool(st['dis'])==bool(da):fails.append('accept state wrong '+tag+str(st['dis']))
                    if st['ov']:fails.append('overflow '+tag)
                    if '100000' in st['txt'] or '100,000' in st['txt']:fails.append('rider amount visible '+tag)
                    if da and '80000' not in (st['note'] or ''):fails.append('no You receive '+tag)
                    if errs:fails.append('pageerror '+tag+str(errs)[:100])
                    pg.close()
    br.close()
print('FAILS',fails);sys.exit(1 if fails else 0)
