/* or76 (1 Jan 2027): the Videos tab. One card per video, a big row per language, play, download and links in place. */
import{a as g,s as M,j as e}from"./index-DpAwH6VP.js";
import{owOpen,owShut}from"./OwAt-or71.js";
const CSS=`.owv{--l:rgba(20,22,30,.1);--s:rgba(20,22,30,.045);display:grid;gap:22px}
.dark .owv{--l:rgba(255,255,255,.14);--s:rgba(255,255,255,.06)}
.owv h3{font-size:19px;font-weight:900;line-height:1.2;margin:0}
.owv .sub{font-size:13.5px;line-height:1.4;opacity:.72;margin-top:3px}
.owv .list{display:grid;gap:14px;margin-top:12px}
@media(min-width:900px){.owv .list{grid-template-columns:1fr 1fr;align-items:start}}
.owv .bar{display:grid;gap:8px}
.owv .seg{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none}
.owv .seg::-webkit-scrollbar{display:none}
.owv .seg button{flex:0 0 auto;min-height:44px;padding:0 16px;border-radius:22px;font-size:14px;font-weight:800;background:var(--s)}
.owv .seg button[aria-pressed=true]{background:#14161e;color:#fff}
.dark .owv .seg button[aria-pressed=true]{background:#fff;color:#14161e}
.owv .seg.lg button{flex:1 1 0;padding:0 8px}
.owv .seg.lg button.es[aria-pressed=true]{background:#ffc53d;color:#221a00}
.owv .seg.lg button.en[aria-pressed=true]{background:#1f5fe0;color:#fff}
.owv .vc{padding:14px;display:grid;gap:12px;scroll-margin-top:80px}
.owv .top{display:flex;gap:12px;align-items:flex-start}
.owv .top.wide{flex-direction:column}
.owv .cov{position:relative;flex:none;width:104px;aspect-ratio:9/16;border-radius:14px;overflow:hidden;background:#14161e}
.owv .wide .cov{width:100%;aspect-ratio:16/9}
.owv .cov img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.owv .rf{display:flex;align-items:center;justify-content:space-between;gap:12px}
.owv .rf p{font-size:13.5px;line-height:1.35;font-weight:700}
.owv .rf p small{display:block;font-size:12.5px;font-weight:500;opacity:.72}
.owv .rf button{flex:none;min-height:44px;padding:0 18px;border-radius:22px;font-size:14px;font-weight:800;color:#fff;background:linear-gradient(90deg,#0b7f75,#12a294)}
.owv .rf button:disabled{opacity:.6}
.owv .up{padding:8px 13px 0;font-size:13px;font-weight:700}
.owv .up.hot{color:#0b7f75}.dark .owv .up.hot{color:#3fd6c6}
.owv .new{position:absolute;left:7px;top:7px;background:#0f8f83;color:#fff;font-size:12px;font-weight:900;border-radius:9px;padding:3px 8px}
.owv .tt{font-size:17px;font-weight:900;line-height:1.22}
.owv .ds{font-size:14px;line-height:1.42;opacity:.82;margin-top:5px}
.owv .pl{display:flex;flex-wrap:wrap;gap:6px;margin-top:9px}
.owv .pl span{font-size:12.5px;font-weight:700;background:var(--s);border-radius:9px;padding:4px 9px}
.owv .ln{border-radius:16px;overflow:hidden;background:var(--s)}
.owv .lh{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:9px 13px;font-weight:900}
.owv .lh b{font-size:17px;letter-spacing:.04em}
.owv .lh span{font-size:13px;font-weight:700;text-align:right}
.owv .es>.lh{background:#ffc53d;color:#221a00}
.owv .en>.lh{background:#1f5fe0;color:#fff}
.owv .bt{display:grid;grid-template-columns:repeat(2,1fr);gap:8px;padding:10px}
.owv .bt a,.owv .bt button,.owv .cp button{display:flex;align-items:center;justify-content:center;min-height:46px;border-radius:13px;font-size:14.5px;font-weight:800;background:#fff;color:#14161e;box-shadow:0 1px 4px rgba(0,0,0,.13);text-align:center;padding:4px 8px}
.dark .owv .bt a,.dark .owv .bt button,.dark .owv .cp button{background:#33363f;color:#fff}
.owv .bt .go{background:linear-gradient(90deg,#0b7f75,#12a294)!important;color:#fff!important}
.owv .op{padding:2px 10px 12px;display:grid;gap:8px}
.owv .op video{width:100%;max-height:72vh;border-radius:13px;background:#000;display:block}
.owv .op p{font-size:13.5px;line-height:1.45}
.owv .cap{white-space:pre-line;overflow-wrap:anywhere;background:#fff;color:#14161e;border-radius:13px;padding:11px}
.dark .owv .cap{background:#24262d;color:#fff}
.owv .cp{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.owv details{border-radius:16px;background:var(--s);padding:12px 14px}
.owv summary{font-size:15px;font-weight:800;cursor:pointer;min-height:30px}
.owv details li{font-size:14px;padding:6px 0;border-top:1px solid var(--l)}
@media(max-width:350px){.owv .cov{width:88px}}`;
const NAME={es:"ESPAÑOL",en:"ENGLISH"},APP={OneWorld:"One World",OneHome:"OneHome",OneRide:"OneRide",OneEvent:"OneEvent",OneJob:"OneJob"};
const https=t=>t&&/^https:\/\//.test(t)?t:null;
const len=s=>{s=Math.round(Number(s));if(!s)return null;const m=Math.floor(s/60),r=s%60;return m?`${m} min${r?` ${r} s`:""}`:`${r} seconds`};
const clk=d=>d.toLocaleTimeString("en-US",{hour:"numeric",minute:"2-digit"}).replace("AM","a.m.").replace("PM","p.m.");
const when=s=>{const d=new Date(s);if(!s||isNaN(d))return null;const q=new Date,o=new Date(q);o.setDate(o.getDate()-1);const day=d.toDateString()===q.toDateString()?"today":d.toDateString()===o.toDateString()?"yesterday":d.toLocaleDateString("en-US",{day:"numeric",month:"long",year:d.getFullYear()===q.getFullYear()?void 0:"numeric"});return day==="today"||day==="yesterday"?`${day} at ${clk(d)}`:day};
const at=p=>p.video_at||p.created_at,ms=p=>new Date(at(p)||0).getTime()||0,ver=(u,p)=>u&&p.video_at?u+(u.includes("?")?"&":"?")+"u="+Math.round(ms(p)/1e3):u;
const save=(p,l,u)=>`https://www.oneworldlabs.ai/save/?v=${encodeURIComponent(u||p.video_url)}&n=${encodeURIComponent(p.slug.replace(/^\d+-/,"").replace(/-(es|en)$/,"")+"-"+(l==="es"?"spanish":"english")+(u?"-cover":""))}`;
const tag=(u,c)=>u+(u.includes("?")?"&":"?")+"c="+c;
async function copy(t){try{await navigator.clipboard.writeText(t);return!0}catch{try{const a=document.createElement("textarea");a.value=t;a.style.cssText="position:fixed;opacity:0";document.body.append(a);a.select();const ok=document.execCommand("copy");a.remove();return ok}catch{return!1}}}
function CopyBtn({label:t,text:s}){const[a,r]=g.useState(0);return e.jsx("button",{type:"button",onClick:async()=>{const ok=await copy(s);r(ok?1:2);setTimeout(()=>r(0),1600)},children:a===1?"Copied":a===2?"Could not copy":t})}
function Row({p,l}){
 const[o,so]=g.useState(null),end=g.useRef(null),tg=k=>{const play=o==="play",n=o===k?null:k;so(n);if(n==="play")owOpen(end.current);else if(play)owShut(end.current)},page=https(p.page_url)||https(p.story_link)||https(p.link),key=p.slug.replace(/^\d+-/,"");
 end.current||(end.current=()=>so(c=>c==="play"?null:c));g.useEffect(()=>()=>owShut(end.current),[]);
 const cv=/-cover[\w-]*\.jpg$/.test(p.cover_url||"")?https(p.cover_url):null,clean=page?page.replace(/[?&]c=[^&]*/,""):null,mb=p.size_mb?`${Math.round(p.size_mb)} MB`:null;
 return e.jsxs("div",{className:"ln "+l,"data-ow":"vid-row","data-lang":l,children:[
  e.jsxs("div",{className:"lh",children:[e.jsx("b",{children:NAME[l]||l.toUpperCase()}),e.jsx("span",{children:[len(p.duration_s),mb].filter(Boolean).join(" · ")})]}),
  when(at(p))&&e.jsx("p",{className:"up"+(Date.now()-ms(p)<864e5?" hot":""),"data-ow":"vid-when",children:"Uploaded "+when(at(p))}),
  e.jsxs("div",{className:"bt",children:[
   e.jsx("a",{className:"go",href:save(p,l),target:"_blank",rel:"noreferrer","data-ow":"vid-save",children:"Download"}),
   e.jsx("button",{type:"button","aria-expanded":o==="play","data-ow":"vid-play",onClick:()=>tg("play"),children:o==="play"?"Close video":"Play"}),
   cv?e.jsx("a",{href:save(p,l,cv),target:"_blank",rel:"noreferrer","data-ow":"vid-cover",children:"Save cover"}):null,
   p.caption?e.jsx("button",{type:"button","aria-expanded":o==="cap","data-ow":"vid-cap",onClick:()=>tg("cap"),children:"Caption"}):null,
   page?e.jsx("a",{href:clean,target:"_blank",rel:"noreferrer","data-ow":"vid-page",children:"Open link page"}):null,
   e.jsx("button",{type:"button","aria-expanded":o==="link","data-ow":"vid-link",onClick:()=>tg("link"),style:(2+!!cv+!!p.caption+!!page)%2?null:{gridColumn:"1 / -1"},children:"Copy link"})]}),
  o==="play"&&e.jsx("div",{className:"op",children:e.jsx("video",{src:ver(p.video_url,p),poster:ver(https(p.cover_url),p)||void 0,controls:!0,autoPlay:!0,playsInline:!0,preload:"metadata"})}),
  o==="cap"&&e.jsxs("div",{className:"op cp1",children:[e.jsx("p",{className:"cap",children:p.caption}),e.jsx("div",{className:"cp",style:{gridTemplateColumns:"1fr"},children:e.jsx(CopyBtn,{label:"Copy caption",text:p.caption})})]}),
  o==="link"&&e.jsx("div",{className:"op",children:clean?e.jsxs(e.Fragment,{children:[
    e.jsx("p",{children:"Every link opens the same page with the same video. Pick the place you will post it, so we can count where the visitors came from."}),
    e.jsxs("div",{className:"cp",children:[e.jsx(CopyBtn,{label:"For WhatsApp",text:tag(clean,"wa-"+key)}),e.jsx(CopyBtn,{label:"For Facebook",text:tag(clean,"fb-"+key)}),e.jsx(CopyBtn,{label:"For an Instagram story",text:tag(clean,"ig-story-"+key)}),e.jsx(CopyBtn,{label:"Anywhere else",text:clean})]})]})
   :e.jsxs(e.Fragment,{children:[e.jsx("p",{children:"This one has no web page. The link opens the video by itself."}),e.jsx("div",{className:"cp",style:{gridTemplateColumns:"1fr"},children:e.jsx(CopyBtn,{label:"Copy video link",text:p.video_url})})]})})]})}
function Card({f,lang:L}){
 const a=f.posts[0],wide=f.shape==="wide",[bad,sb]=g.useState([]),c=f.posts.map(p=>ver(https(p.cover_url),p)).find(u=>u&&!bad.includes(u));
 const post=f.posts.map(p=>https(p.post_url)).find(Boolean);
 return e.jsxs("article",{className:"card vc","data-ow":"vid-card",children:[
  e.jsxs("div",{className:"top"+(wide?" wide":""),children:[
   e.jsxs("div",{className:"cov",children:[c&&e.jsx("img",{src:c,alt:"",loading:"lazy",onError:()=>sb(b=>[...b,c])}),f.fresh&&e.jsx("span",{className:"new",children:"New"})]}),
   e.jsxs("div",{style:{minWidth:0},children:[e.jsx("p",{className:"tt",children:f.title}),a.description&&e.jsx("p",{className:"ds",children:a.description}),
    e.jsxs("div",{className:"pl",children:[e.jsx("span",{children:APP[a.app]||a.app}),e.jsx("span",{children:wide?"Wide, 16 by 9":"Reel, tall"}),f.page&&e.jsx("span",{children:"Has a link page"}),post&&e.jsx("span",{children:"Posted"})]})]})]}),
  f.posts.filter(p=>L==="all"||f.lang(p)===L).map(p=>e.jsx(Row,{p,l:f.lang(p)},p.slug)),
  post&&e.jsx("div",{className:"cp",style:{display:"grid"},children:e.jsx("a",{href:post,target:"_blank",rel:"noreferrer",className:"ow-field rounded-xl px-3 py-3 text-center text-[14px] font-extrabold",children:"Open it on Instagram"})})]})}
export default function OwVideos({nonce:n}){
 const[d,sd]=g.useState(null),[err,se]=g.useState(""),[L,sL]=g.useState("all"),[A,sA]=g.useState("all"),[Y,sY]=g.useState("all"),[k,sk]=g.useState(0),[ck,sck]=g.useState(null),[bz,sbz]=g.useState(!0),last=g.useRef(0);
 g.useEffect(()=>{let on=!0;last.current=Date.now();sbz(!0);(async()=>{const{data:x,error:q}=await M.rpc("admin_marketing_posts");if(!on)return;if(q){se(q.message||"error");return}se("");sd(x);sck(new Date)})().catch(x=>on&&se(String(x&&x.message||x))).finally(()=>on&&sbz(!1));return()=>{on=!1}},[n,k]);
 g.useEffect(()=>{const go=w=>()=>{if(document.visibilityState==="visible"&&Date.now()-last.current>w)sk(c=>c+1)},a=go(5e3),b=go(11e4);document.addEventListener("visibilitychange",a);const i=setInterval(b,12e4);return()=>{document.removeEventListener("visibilitychange",a);clearInterval(i)}},[]);
 const style=e.jsx("style",{children:CSS});
 if(err&&!d)return e.jsxs("div",{className:"owv",children:[style,e.jsxs("div",{className:"card vc",children:[e.jsx("p",{className:"tt",children:"The videos did not load."}),e.jsx("p",{className:"ds",children:"Check your connection and try again."}),e.jsx("div",{className:"cp",style:{gridTemplateColumns:"1fr"},children:e.jsx("button",{type:"button",onClick:()=>{se("");sk(c=>c+1)},children:"Try again"})})]})]});
 if(!d)return e.jsxs("div",{className:"space-y-2",children:[e.jsx("div",{className:"card h-28 animate-pulse"}),e.jsx("div",{className:"card h-64 animate-pulse"})]});
 const lang=p=>(p.languages&&p.languages[0])||(/-es$/.test(p.slug)?"es":"en"),m=new Map;
 for(const p of d.posts){if(!https(p.video_url)||p.status==="killed")continue;const q=p.slug.replace(/-(es|en)$/,"");(m.get(q)||m.set(q,[]).get(q)).push(p)}
 const now=new Date(d.today).getTime(),fams=[...m].map(([key,ps])=>{ps.sort((a,b)=>(lang(a)==="es"?0:1)-(lang(b)==="es"?0:1));const en=ps.find(p=>lang(p)==="en")||ps[0],t=(key.match(/^(\d{4})(\d\d)(\d\d)/)||[]).slice(1).join("-");
  return{key,at:Math.max(...ps.map(ms)),posts:ps,lang,shape:en.shape||"tall",title:en.title,app:en.app,fresh:t&&now-new Date(t).getTime()<8*864e5&&en.shape!=="wide",page:ps.some(p=>https(p.page_url)||https(p.story_link)||https(p.link)),posted:ps.some(p=>p.status==="posted"),t,pr:Math.min(...ps.map(p=>p.priority??99))}}).sort((a,b)=>b.at-a.at||b.t.localeCompare(a.t)||a.pr-b.pr||a.key.localeCompare(b.key));
 const apps=[...new Set(fams.map(f=>f.app))],show=fams.filter(f=>(Y==="all"||(Y==="reel"?f.shape!=="wide":Y==="wide"?f.shape==="wide":f.page))&&(A==="all"||f.app===A)&&(L==="all"||f.posts.some(p=>lang(p)===L)));
 const S=[["Reels for Instagram","Tall, full phone screen. Download one, then upload it in the Instagram app.",show.filter(f=>f.shape!=="wide"&&!f.posted)],["Wide videos","16 by 9, like a TV. For the website, YouTube, WhatsApp and Facebook.",show.filter(f=>f.shape==="wide")],["Already on Instagram","Posted. You can still download it or share it again.",show.filter(f=>f.shape!=="wide"&&f.posted)]];
 const mk=d.posts.filter(p=>!https(p.video_url)&&(p.status==="producing"||p.status==="planned"));
 const B=(v,cur,set,t,c)=>e.jsx("button",{type:"button",className:c,"aria-pressed":cur===v,onClick:()=>set(v),children:t},v);
 const nw=fams.length?fams.reduce((a,b)=>b.at>a.at?b:a):null;
 return e.jsxs("div",{className:"owv","data-ow":"videos",children:[style,
  e.jsxs("div",{className:"rf",children:[e.jsxs("p",{"aria-live":"polite","data-ow":"vid-new",children:[nw?`Newest: ${nw.title}, ${when(nw.at)}`:"No videos yet",e.jsx("small",{children:err?"Could not check just now. Tap Refresh.":bz?"Checking for new videos":ck?`Updates by itself. Last check ${clk(ck)}`:""})]}),e.jsx("button",{type:"button",disabled:bz,"data-ow":"vid-refresh",onClick:()=>sk(c=>c+1),children:"Refresh"})]}),
  e.jsxs("div",{className:"bar",children:[e.jsxs("div",{className:"seg lg",role:"group","aria-label":"Language",children:[B("all",L,sL,"Both"),B("es",L,sL,"Español","es"),B("en",L,sL,"English","en")]}),
   e.jsxs("div",{className:"seg",role:"group","aria-label":"Type",children:[B("all",Y,sY,"All"),B("reel",Y,sY,"Reels"),B("wide",Y,sY,"Wide"),B("link",Y,sY,"Link pages")]}),
   e.jsxs("div",{className:"seg",role:"group","aria-label":"App",children:[B("all",A,sA,"All apps"),...apps.map(a=>B(a,A,sA,APP[a]||a))]})]}),
  ...S.filter(s=>s[2].length).map(s=>e.jsxs("section",{children:[e.jsx("h3",{children:s[0]}),e.jsx("p",{className:"sub",children:s[1]}),e.jsx("div",{className:"list",children:s[2].map(f=>e.jsx(Card,{f,lang:L},f.key))})]},s[0])),
  !show.length&&e.jsx("p",{className:"card vc ds",children:"No video matches. Choose Both, All and All apps."}),
  mk.length>0&&e.jsxs("details",{children:[e.jsx("summary",{children:`Not finished yet (${mk.length})`}),e.jsx("ul",{style:{marginTop:8},children:mk.map(p=>e.jsx("li",{children:p.title},p.slug))})]})]})}
