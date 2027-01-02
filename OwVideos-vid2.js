/* vid2 (Lee, 2 Jan 2027): one card per film. Language and version are switches on the card, one set of buttons under it. Filters: language, format, app on two short rows that never scroll sideways. */
import{a as g,s as M,j as e}from"./index-DpAwH6VP.js";
import{owOpen,owShut}from"./OwAt-or71.js";
const CSS=`.owv{--l:rgba(20,22,30,.1);--s:rgba(20,22,30,.045);display:grid;gap:22px}
.dark .owv{--l:rgba(255,255,255,.14);--s:rgba(255,255,255,.06)}
.owv h3{font-size:19px;font-weight:900;line-height:1.2;margin:0}
.owv .sub{font-size:13.5px;line-height:1.4;opacity:.72;margin-top:3px}
.owv .list{display:grid;gap:14px;margin-top:12px}
@media(min-width:900px){.owv .list{grid-template-columns:1fr 1fr;align-items:start}}
.owv .bar{display:grid;gap:10px}
.owv .sw{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:4px;padding:4px;border-radius:16px;background:var(--s)}
.owv .sw button{min-height:44px;padding:4px 6px;border-radius:12px;font-size:14px;font-weight:800;line-height:1.15;transition:background .15s}
.owv .sw button[aria-pressed=true]{background:#14161e;color:#fff;box-shadow:0 1px 4px rgba(0,0,0,.2)}
.dark .owv .sw button[aria-pressed=true]{background:#fff;color:#14161e}
.owv .sw button.es[aria-pressed=true]{background:#ffc53d;color:#221a00}
.owv .sw button.en[aria-pressed=true]{background:#1f5fe0;color:#fff}
.owv .pk{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.owv .pk label{position:relative;display:block;border-radius:16px;background:var(--s);padding:8px 34px 8px 14px;min-height:56px}
.owv .pk label.on{background:rgba(18,162,148,.16)}
.owv .pk small{display:block;font-size:12.5px;font-weight:600;opacity:.72}
.owv .pk b{display:block;font-size:15px;font-weight:800;line-height:1.25}
.owv .pk select{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer;font-size:16px}
.owv .pk label:focus-within{outline:2px solid #12a294}
.owv .pk svg{position:absolute;right:12px;top:50%;margin-top:-8px;width:16px;height:16px}
.owv .ct{display:flex;align-items:center;justify-content:space-between;gap:10px;font-size:13.5px;font-weight:700;min-height:44px}
.owv .ct button{min-height:44px;padding:0 14px;font-weight:800;color:#0b7f75}.dark .owv .ct button{color:#3fd6c6}
.owv .vc{padding:14px;display:grid;gap:12px;scroll-margin-top:80px}
.owv .top{display:flex;gap:12px;align-items:flex-start}
.owv .top.wide{flex-direction:column}
.owv .cov{position:relative;flex:none;width:104px;aspect-ratio:9/16;border-radius:14px;overflow:hidden;background:#14161e}
.owv .wide .cov{width:100%;aspect-ratio:16/9}
.owv .cov .pb{position:absolute;inset:0;display:grid;place-items:center;z-index:1}
.owv .cov .pb i{display:grid;place-items:center;width:46px;height:46px;border-radius:50%;background:rgba(10,12,18,.62);border:1.5px solid rgba(255,255,255,.85)}
.owv .cov .new{z-index:2;pointer-events:none}
.owv .ft{font-size:13px;font-weight:700;opacity:.8;margin-top:8px}
.owv .bt .full{grid-column:1/-1}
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
function Row({p,l,play:pl}){
 const[o,so]=g.useState(null),end=g.useRef(null),tg=k=>{const play=o==="play",n=o===k?null:k;so(n);if(n==="play")owOpen(end.current);else if(play)owShut(end.current)},page=https(p.page_url)||https(p.story_link)||https(p.link),key=p.slug.replace(/^\d+-/,"");
 end.current||(end.current=()=>so(c=>c==="play"?null:c));g.useEffect(()=>()=>owShut(end.current),[]);
 const cv=/-cover[\w-]*\.jpg$/.test(p.cover_url||"")?https(p.cover_url):null,clean=page?page.replace(/[?&]c=[^&]*/,""):null,mb=p.size_mb?`${Math.round(p.size_mb)} MB`:null;
 pl.current=()=>tg("play");
 return e.jsxs("div",{className:"ln","data-ow":"vid-row","data-lang":l,children:[
  e.jsxs("div",{className:"bt",children:[
   e.jsx("a",{className:"go",href:save(p,l),target:"_blank",rel:"noreferrer","data-ow":"vid-save",children:`Download${mb?" "+mb:""}`}),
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
const Sw=({label:t,v,set,opts:o})=>e.jsx("div",{className:"sw",role:"group","aria-label":t,children:o.map(([k,x,c])=>e.jsx("button",{type:"button",className:c,"aria-pressed":v===k,onClick:()=>set(k),children:x},k))});
function Card({f,lang:L}){
 const[l0,sl]=g.useState(null),[t0,st]=g.useState(null),pl=g.useRef(null),wide=f.shape==="wide",[bad,sb]=g.useState([]);
 g.useEffect(()=>{sl(null)},[L]);
 const ts=f.takes,tk=ts.includes(t0)?t0:ts[0],ps=f.posts.filter(p=>f.take(p)===tk),ls=["es","en"].filter(k=>ps.some(p=>f.lang(p)===k)),w=l0||(L==="all"?ls[0]:L),l=ls.includes(w)?w:ls[0],p=ps.find(q=>f.lang(q)===l)||ps[0];
 const c=[p,...ps].map(q=>ver(https(q.cover_url),q)).find(u=>u&&!bad.includes(u)),post=https(p.post_url),ds=p.description||f.posts[0].description;
 return e.jsxs("article",{className:"card vc","data-ow":"vid-card",children:[
  e.jsxs("div",{className:"top"+(wide?" wide":""),children:[
   e.jsxs("div",{className:"cov",children:[c&&e.jsx("img",{src:c,alt:"",loading:"lazy",onError:()=>sb(b=>[...b,c])}),f.fresh&&e.jsx("span",{className:"new",children:"New"}),
    e.jsx("button",{type:"button",className:"pb","data-ow":"vid-cov-play","aria-label":`Play ${f.title}`,onClick:()=>pl.current&&pl.current(),children:e.jsx("i",{children:e.jsx("svg",{viewBox:"0 0 24 24",width:20,height:20,fill:"#fff","aria-hidden":"true",children:e.jsx("path",{d:"M8 5v14l11-7z"})})})})]}),
   e.jsxs("div",{style:{minWidth:0},children:[e.jsx("p",{className:"tt",children:f.title}),ds&&e.jsx("p",{className:"ds",children:ds}),
    e.jsx("p",{className:"ft",children:[APP[p.app]||p.app,len(p.duration_s),post&&"Posted"].filter(Boolean).join(" · ")}),
    when(at(p))&&e.jsx("p",{className:"ft","data-ow":"vid-when",style:{marginTop:2},children:"Uploaded "+when(at(p))})]})]}),
  e.jsxs("div",{className:"bar",children:[
   ls.length>1?e.jsx(Sw,{label:"Language",v:l,set:sl,opts:[["es","Español","es"],["en","English","en"]]}):e.jsx("p",{className:"ft",style:{marginTop:0},"data-ow":"vid-one",children:l==="es"?"Only in Spanish":"Only in English"}),
   ts.length>1&&e.jsx(Sw,{label:"Version",v:tk,set:st,opts:[["talk","You speak"],["music","Music only"]].filter(z=>ts.includes(z[0]))})]}),
  e.jsx(Row,{p,l,play:pl},p.slug),
  post&&e.jsx("div",{className:"cp",style:{display:"grid",gridTemplateColumns:"1fr"},children:e.jsx("a",{href:post,target:"_blank",rel:"noreferrer",className:"ow-field rounded-xl px-3 py-3 text-center text-[14px] font-extrabold",children:"Open on Instagram"})})]})}
const Pick=({label:t,v,set,opts:o})=>e.jsxs("label",{className:v!=="all"?"on":"",children:[e.jsx("small",{children:t}),e.jsx("b",{children:(o.find(x=>x[0]===v)||o[0])[1]}),e.jsx("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:2.6,strokeLinecap:"round",strokeLinejoin:"round","aria-hidden":"true",children:e.jsx("path",{d:"M6 9l6 6 6-6"})}),e.jsx("select",{value:v,"aria-label":t,onChange:x=>set(x.target.value),children:o.map(x=>e.jsx("option",{value:x[0],children:x[1]},x[0]))})]});
export default function OwVideos({nonce:n}){
 const[d,sd]=g.useState(null),[err,se]=g.useState(""),[L,sL]=g.useState("all"),[A,sA]=g.useState("all"),[Y,sY]=g.useState("all"),[k,sk]=g.useState(0),[ck,sck]=g.useState(null),[bz,sbz]=g.useState(!0),last=g.useRef(0);
 g.useEffect(()=>{let on=!0;last.current=Date.now();sbz(!0);(async()=>{const{data:x,error:q}=await M.rpc("admin_marketing_posts");if(!on)return;if(q){se(q.message||"error");return}se("");sd(x);sck(new Date)})().catch(x=>on&&se(String(x&&x.message||x))).finally(()=>on&&sbz(!1));return()=>{on=!1}},[n,k]);
 g.useEffect(()=>{const go=w=>()=>{if(document.visibilityState==="visible"&&Date.now()-last.current>w)sk(c=>c+1)},a=go(5e3),b=go(11e4);document.addEventListener("visibilitychange",a);const i=setInterval(b,12e4);return()=>{document.removeEventListener("visibilitychange",a);clearInterval(i)}},[]);
 const style=e.jsx("style",{children:CSS});
 if(err&&!d)return e.jsxs("div",{className:"owv",children:[style,e.jsxs("div",{className:"card vc",children:[e.jsx("p",{className:"tt",children:"The videos did not load."}),e.jsx("p",{className:"ds",children:"Check your connection and try again."}),e.jsx("div",{className:"cp",style:{gridTemplateColumns:"1fr"},children:e.jsx("button",{type:"button",onClick:()=>{se("");sk(c=>c+1)},children:"Try again"})})]})]});
 if(!d)return e.jsxs("div",{className:"space-y-2",children:[e.jsx("div",{className:"card h-28 animate-pulse"}),e.jsx("div",{className:"card h-64 animate-pulse"})]});
 const lang=p=>(p.languages&&p.languages[0])||(/-es$/.test(p.slug)?"es":"en"),m=new Map;
 for(const p of d.posts){if(!https(p.video_url)||p.status==="killed")continue;const q=p.slug.replace(/-(es|en)$/,"").replace(/^\d+-one-world-premiere-(talking-|short-?)?(reel)?.*$/,(_,t,r)=>"20270101-one-world-premiere-"+(r?"reel":"wide"));(m.get(q)||m.set(q,[]).get(q)).push(p)}
 const take=p=>/-premiere-talking/.test(p.slug)?"talk":/-premiere-/.test(p.slug)?"music":"one";
 const now=new Date(d.today).getTime(),fams=[...m].map(([key,ps])=>{ps.sort((a,b)=>(lang(a)==="es"?0:1)-(lang(b)==="es"?0:1));const en=ps.find(p=>lang(p)==="en")||ps[0],t=(key.match(/^(\d{4})(\d\d)(\d\d)/)||[]).slice(1).join("-");
  return{key,at:Math.max(...ps.map(ms)),posts:ps,lang,take,takes:["talk","music","one"].filter(k=>ps.some(p=>take(p)===k)),shape:en.shape||"tall",title:/-premiere-/.test(key)?"One World Premiere":en.title,app:en.app,fresh:t&&now-new Date(t).getTime()<8*864e5&&en.shape!=="wide",page:ps.some(p=>https(p.page_url)||https(p.story_link)||https(p.link)),posted:ps.some(p=>p.status==="posted"),t,pr:Math.min(...ps.map(p=>p.priority??99))}}).sort((a,b)=>b.at-a.at||b.t.localeCompare(a.t)||a.pr-b.pr||a.key.localeCompare(b.key));
 const apps=[...new Set(fams.map(f=>f.app))],show=fams.filter(f=>(Y==="all"||(Y==="reel"?f.shape!=="wide":Y==="wide"?f.shape==="wide":f.page))&&(A==="all"||f.app===A)&&(L==="all"||f.posts.some(p=>lang(p)===L)));
 const S=[["Reels for Instagram","Tall, full phone screen. Download one, then upload it in the Instagram app.",show.filter(f=>f.shape!=="wide"&&!f.posted)],["Wide videos","16 by 9, like a TV. For the website, YouTube, WhatsApp and Facebook.",show.filter(f=>f.shape==="wide")],["Already on Instagram","Posted. You can still download it or share it again.",show.filter(f=>f.shape!=="wide"&&f.posted)]];
 const mk=d.posts.filter(p=>!https(p.video_url)&&(p.status==="producing"||p.status==="planned"));
 const nw=fams.length?fams.reduce((a,b)=>b.at>a.at?b:a):null;
 return e.jsxs("div",{className:"owv","data-ow":"videos",children:[style,
  e.jsxs("div",{className:"rf",children:[e.jsxs("p",{"aria-live":"polite","data-ow":"vid-new",children:[nw?`Newest: ${nw.title}, ${when(nw.at)}`:"No videos yet",e.jsx("small",{children:err?"Could not check just now. Tap Refresh.":bz?"Checking for new videos":ck?`Updates by itself. Last check ${clk(ck)}`:""})]}),e.jsx("button",{type:"button",disabled:bz,"data-ow":"vid-refresh",onClick:()=>sk(c=>c+1),children:"Refresh"})]}),
  e.jsxs("div",{className:"bar","data-ow":"vid-filters",children:[e.jsx(Sw,{label:"Language",v:L,set:sL,opts:[["all","Both"],["es","Español","es"],["en","English","en"]]}),
   e.jsxs("div",{className:"pk",children:[e.jsx(Pick,{label:"Format",v:Y,set:sY,opts:[["all","All formats"],["reel","Reels, tall"],["wide","Wide"],["link","With link page"]]}),e.jsx(Pick,{label:"App",v:A,set:sA,opts:[["all","All apps"],...apps.map(a=>[a,APP[a]||a])]})]}),
   e.jsxs("div",{className:"ct",children:[e.jsx("span",{"aria-live":"polite","data-ow":"vid-count",children:show.length===fams.length?`${fams.length} videos`:`${show.length} of ${fams.length} videos`}),(L!=="all"||Y!=="all"||A!=="all")&&e.jsx("button",{type:"button","data-ow":"vid-clear",onClick:()=>{sL("all");sY("all");sA("all")},children:"Clear filters"})]})]}),
  ...S.filter(s=>s[2].length).map(s=>e.jsxs("section",{children:[e.jsx("h3",{children:s[0]}),e.jsx("p",{className:"sub",children:s[1]}),e.jsx("div",{className:"list",children:s[2].map(f=>e.jsx(Card,{f,lang:L},f.key))})]},s[0])),
  !show.length&&e.jsx("p",{className:"card vc ds",children:"No video matches these filters."}),
  mk.length>0&&e.jsxs("details",{children:[e.jsx("summary",{children:`Not finished yet (${mk.length})`}),e.jsx("ul",{style:{marginTop:8},children:mk.map(p=>e.jsx("li",{children:p.title},p.slug))})]})]})}
