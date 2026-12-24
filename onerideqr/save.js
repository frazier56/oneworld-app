/* Save a page to the phone, and share a link. Used by the wait list and the QR screen.
   Inside the One World app, or an app's own small browser, there is no address bar and no menu, so nothing can be saved from there:
   the button opens the same page in the phone's real browser, on an address the One World app does not take over. */
(function(){
var ev=null,onev=null,ua=navigator.userAgent,ios=/iPhone|iPad|iPod/.test(ua)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1),
nat=function(){try{return!!(window.Capacitor&&Capacitor.isNativePlatform&&Capacitor.isNativePlatform())}catch(e){return false}},
inapp=function(){return nat()||/FBAN|FBAV|Instagram|WhatsApp|Line\/|TikTok|; wv\)/i.test(ua)||(ios&&!/Safari\//.test(ua))};
addEventListener("beforeinstallprompt",function(e){e.preventDefault();ev=e;onev&&onev()});
var S={es:{h:"Agregar a tu pantalla de inicio",now:"Guardar ahora",ios:["Toca el botón de compartir de Safari (el cuadro con la flecha hacia arriba).","Baja y toca Agregar a inicio.","Toca Agregar."],and:["Toca los tres puntos ⋮ arriba a la derecha.","Toca Agregar a la pantalla principal.","Toca Agregar."],in:"Desde aquí no se puede guardar. Copia el enlace y pégalo en Chrome o Safari.",cp:"Copiar enlace",x:"Cerrar",c:"Enlace copiado",have:"Ya está guardado en tu celular."},
en:{h:"Add to your home screen",now:"Save now",ios:["Tap the Safari share button (the square with the arrow up).","Scroll down and tap Add to Home Screen.","Tap Add."],and:["Tap the three dots ⋮ at the top right.","Tap Add to Home screen.","Tap Add."],in:"It can't be saved from here. Copy the link and paste it into Chrome or Safari.",cp:"Copy link",x:"Close",c:"Link copied",have:"It is already saved on your phone."}};
var B="width:100%;min-height:54px;border:0;border-radius:16px;margin-top:12px;font:700 17px Inter,system-ui,sans-serif;",M=B+"background:linear-gradient(110deg,#0a5f58,#0e8177);color:#fff",G=B+"background:#E9EDEE;color:#0B0F1A";
function sheet(l,html,main,act){var old=document.getElementById("ows");old&&old.remove();var last=document.activeElement,b=document.createElement("div");b.id="ows";b.setAttribute("style","position:fixed;inset:0;z-index:99;background:rgba(0,0,0,.55);display:flex;align-items:flex-end;justify-content:center");
 b.innerHTML='<div role="dialog" aria-modal="true" aria-labelledby="ows-h" style="width:100%;max-width:480px;text-align:left;background:#FAFAF8;color:#0B0F1A;border-radius:24px 24px 0 0;padding:22px 20px calc(22px + env(safe-area-inset-bottom));font:500 17px/1.4 Inter,system-ui,sans-serif"><h2 id="ows-h" style="font-size:22px;margin:0 0 10px">'+S[l].h+"</h2>"+html+(main?'<button type="button" data-m style="'+M+'">'+main+"</button>":"")+'<button type="button" data-x style="'+(main?G:M)+'">'+S[l].x+"</button></div>";
 function off(){onev=null;b.remove();removeEventListener("keydown",k);last&&last.focus&&last.focus()}function k(e){e.key==="Escape"&&off()}
 b.onclick=function(e){(e.target===b||e.target.hasAttribute("data-x"))&&off()};if(main)b.querySelector("[data-m]").onclick=function(e){act(e.currentTarget,off)};addEventListener("keydown",k);document.body.append(b);b.querySelector("button").focus({preventScroll:true})}
async function ask(){var e=ev;ev=null;try{e.prompt();await e.userChoice}catch(x){}}
function steps(l){var t=S[l];if(ev&&!onev)onev=null;var li='<ol style="margin:0;padding-left:24px">'+(ios?t.ios:t.and).map(function(x){return'<li style="margin:0 0 8px">'+x+"</li>"}).join("")+"</ol>";
 if(ev)return sheet(l,"",t.now,function(_,off){off();ask()});sheet(l,li);onev=function(){steps(l)}}
function copy(l,url){sheet(l,'<p style="margin:0;font-weight:600">'+S[l].in+'</p><p style="margin:10px 0 0;font-size:15px;overflow-wrap:anywhere;user-select:all">'+url+"</p>",S[l].cp,async function(b){try{await navigator.clipboard.writeText(url);b.textContent=S[l].c}catch(e){var r=document.createRange();r.selectNodeContents(b.previousElementSibling);var g=getSelection();g.removeAllRanges();g.addRange(r);try{document.execCommand("copy")&&(b.textContent=S[l].c)}catch(x){}}})}
/* leave for the real browser; if nothing opened, offer the link */
async function out(l,url){var gone=false,f=function(){gone=true};addEventListener("blur",f);var v=function(){document.visibilityState==="hidden"&&f()};document.addEventListener("visibilitychange",v);
 try{var P=nat()&&Capacitor.Plugins&&Capacitor.Plugins.Browser;if(P&&P.open){await P.open({url:url});gone=true}
 else if(/Android/.test(ua))location.href="intent://"+url.replace(/^https:\/\//,"")+"#Intent;scheme=https;package=com.android.chrome;end";
 else if(ios)location.href="x-safari-"+url;else window.open(url,"_blank")}catch(e){}
 setTimeout(function(){removeEventListener("blur",f);document.removeEventListener("visibilitychange",v);gone||copy(l,url)},1800)}
window.OWSAVE={inapp:inapp,native:nat,sheet:function(l,h,html,main,act){var o=S[l].h;S[l].h=h;sheet(l,html,main,function(b,off){off();act()});S[l].h=o},out:out,steps:steps,standalone:function(){return!nat()&&(matchMedia("(display-mode: standalone)").matches||navigator.standalone===true)},
 save:function(l,url){if(OWSAVE.standalone())return sheet(l,'<p style="margin:0">'+S[l].have+"</p>");if(inapp())return out(l,url);if(ev)return ask();steps(l)},
 share:async function(text,url){if(navigator.share){try{await navigator.share({text:text,url:url});return}catch(e){if(e&&e.name==="AbortError")return}}location.href="https://wa.me/?text="+encodeURIComponent(text+" "+url)}};
})();
