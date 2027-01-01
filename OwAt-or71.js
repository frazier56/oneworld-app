/* or71 (1 Jan 2027): the admin page remembers its open tab and place, so leaving a video or a link page comes back to where you clicked. */
const K="ow-admin-at",AGE=216e5;let cur=null;
const put=()=>{if(cur)try{sessionStorage.setItem(K,JSON.stringify({...cur,y:Math.round(window.scrollY),at:Date.now()}))}catch{}};
export function owAt(){try{const z=JSON.parse(sessionStorage.getItem(K)||"null");return z&&Date.now()-z.at<AGE?z:null}catch{return null}}
/* keeps the open tab; the place is written on every tap and when the page goes away */
export function owKeep(b,t){const was=owAt(),same=was&&was.b===b&&was.t===t;cur={b,t};if(!same)put();
 const hid=()=>{document.visibilityState==="hidden"&&put()};
 document.addEventListener("click",put,!0);window.addEventListener("pagehide",put);document.addEventListener("visibilitychange",hid);
 return()=>{document.removeEventListener("click",put,!0);window.removeEventListener("pagehide",put);document.removeEventListener("visibilitychange",hid)}}
/* once per open: wait until the list is long enough, then go to the old place; a touch stops it */
export function owBack(){const z=owAt();if(!z||!(z.y>40))return;let n=0,off=!1,k=()=>{off=!0};const ev=["touchstart","wheel","keydown","mousedown"];ev.forEach(x=>window.addEventListener(x,k,{passive:!0,once:!0}));
 const end=()=>{clearInterval(i);ev.forEach(x=>window.removeEventListener(x,k))},i=setInterval(()=>{if(off||++n>80)return end();if(document.documentElement.scrollHeight-innerHeight>=z.y){window.scrollTo({top:z.y,behavior:"auto"});if(Math.abs(window.scrollY-z.y)<3&&n>3)end()}},100);return end}
/* one open video at a time; the phone's Back button closes it and stays on this page */
let shut=null;
if(typeof window<"u")window.addEventListener("popstate",()=>{if(!shut)return;const f=shut;shut=null;try{document.fullscreenElement&&document.exitFullscreen()}catch{}f()});
const mine=()=>{try{return!!(history.state&&history.state.owv)}catch{return!1}};
export function owOpen(f){if(shut&&shut!==f)shut();shut=f;if(!mine())try{history.pushState({...(history.state||{}),owv:1},"")}catch{}}
export function owShut(f){if(shut!==f)return;shut=null;if(mine())history.back()}
