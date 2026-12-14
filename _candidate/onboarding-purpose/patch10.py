import re
P='/tmp/onb/index-DpAwH6VP.js'
s=open(P).read()
def rep(a,b,cnt=1):
    global s
    assert s.count(a)==cnt,(a[:70],s.count(a))
    s=s.replace(a,b)
# A unified progress (12 steps)
rep('a.jsx("span",{children:"One ID"}),a.jsxs("span",{children:[ae+1," / ",ur.length]})',
    'a.jsx("span",{children:u(n,"Step","Paso")}),a.jsxs("span",{children:[ae+1," / ",ur.length+obzSteps.length]})')
rep('"aria-valuemin":1,"aria-valuemax":ur.length,"aria-valuenow":ae+1,children:[a.jsxs("div",{className:"ow-onboarding-progress-caption"',
    '"aria-valuemin":1,"aria-valuemax":ur.length+obzSteps.length,"aria-valuenow":ae+1,"aria-valuetext":u(n,"Step "+(ae+1)+" of "+(ur.length+obzSteps.length),"Paso "+(ae+1)+" de "+(ur.length+obzSteps.length)),children:[a.jsxs("div",{className:"ow-onboarding-progress-caption"')
rep('ur.map((Oe,ze)=>a.jsx("span",{"data-state":ze<ae?"complete":ze===ae?"current":"upcoming"},ze))',
    '[...ur,...obzSteps].map((Oe,ze)=>a.jsx("span",{"data-state":ze<ae?"complete":ze===ae?"current":"upcoming"},ze))')
# profile progress
rep('"aria-valuemin":1,"aria-valuemax":obzSteps.length,"aria-valuenow":n+1,children:[a.jsxs("div",{className:"ow-onboarding-progress-caption",children:[a.jsx("span",{children:u(t,"Your profile","Su perfil")}),a.jsxs("span",{children:[n+1," / ",obzSteps.length]})]})',
    '"aria-valuemin":1,"aria-valuemax":ur.length+obzSteps.length,"aria-valuenow":ur.length+n+1,"aria-valuetext":u(t,"Step "+(ur.length+n+1)+" of "+(ur.length+obzSteps.length),"Paso "+(ur.length+n+1)+" de "+(ur.length+obzSteps.length)),children:[a.jsxs("div",{className:"ow-onboarding-progress-caption",children:[a.jsx("span",{children:u(t,"Step","Paso")}),a.jsxs("span",{children:[ur.length+n+1," / ",ur.length+obzSteps.length]})]})')
rep('obzSteps.map((r,o)=>a.jsx("span",{"data-state":o<n?"complete":o===n?"current":"upcoming"},o))',
    '[...ur,...obzSteps].map((r,o)=>a.jsx("span",{"data-state":o<ur.length+n?"complete":o===ur.length+n?"current":"upcoming"},o))')
# B heading focus target
rep('a.jsx("h1",{className:"text-[22px] font-extrabold tracking-tight",children:e})',
    'a.jsx("h1",{tabIndex:-1,"data-ow-step":"1",className:"text-[22px] font-extrabold tracking-tight outline-none",children:e})')
# analytics + focus + click events
rep('Fr=()=>{const ae=ur.indexOf(o);',
    'obzFx=m.useEffect(()=>{try{xs("onboarding_step_viewed","onboarding",{step:o,lang:n});const hh=document.querySelector("h1[data-ow-step]");hh&&hh.focus({preventScroll:!0});const ck=ev=>{const t=ev.target&&ev.target.closest?ev.target.closest("[data-ow]"):null;if(!t)return;const k=t.getAttribute("data-ow");k==="setup-back"?xs("onboarding_back","onboarding",{step:o}):(k==="setup-skip"||k==="setup-next"||k==="sms-later")&&xs("onboarding_skipped","onboarding",{step:o})};document.addEventListener("click",ck,!0);return()=>document.removeEventListener("click",ck,!0)}catch{}},[o]),obzFe=m.useEffect(()=>{if(h)try{xs("onboarding_error","onboarding",{step:o,reason:/inv[aá]lid/i.test(h)?"invalid":/many|demasiad|l[ií]mite|rate/i.test(h)?"rate_limit":/expir|venc/i.test(h)?"expired":"other"})}catch{}},[h]),Fr=()=>{const ae=ur.indexOf(o);')
# C skip + why lines
rep('disabled:!obzP.photo,children:s("continue")}),a.jsx(Md,{onClick:()=>obzGo("tiles")',
    'disabled:!obzP.photo,children:s("continue")}),a.jsx(Md,{onClick:()=>obzGo("setupAbout"),disabled:l,"data-ow":"setup-skip",children:u(n,"Skip for now","Omitir por ahora")}),a.jsx(Md,{onClick:()=>obzGo("tiles")')
rep('children:s("continue")}),a.jsx(Md,{onClick:()=>obzGo("setupPhoto"),disabled:l,"data-ow":"setup-back"',
    'children:s("continue")}),a.jsx(Md,{onClick:()=>obzGo("setupLinks"),disabled:l,"data-ow":"setup-skip",children:u(n,"Skip for now","Omitir por ahora")}),a.jsx(Md,{onClick:()=>obzGo("setupPhoto"),disabled:l,"data-ow":"setup-back"')
rep('A real face builds trust fast.","La gente contrata, viaja y paga a quien puede ver. Una cara real genera confianza rápido.")',
    'A real face builds trust fast and lifts your OneScore. About 2 minutes left.","La gente contrata, viaja y paga a quien puede ver. Una cara real genera confianza y sube su OneScore. Faltan unos 2 minutos.")')
rep('before they say yes.","Dos líneas sobre lo que hace. Es lo primero que la gente lee antes de decir que sí.")',
    'before they say yes. It counts toward your OneScore.","Dos líneas sobre lo que hace. Es lo primero que la gente lee antes de decir que sí. Suma a su OneScore.")')
rep('so your reviews count toward your OneScore.","Vincule sus cuentas de Google y redes para que sus reseñas sumen a su OneScore.")',
    'so your reviews count toward your OneScore. We only read, never post.","Vincule sus cuentas de Google y redes para que sus reseñas sumen a su OneScore. Solo leemos, nunca publicamos.")')
rep('a.jsx(Md,{onClick:()=>obzGo("setupFeed"),disabled:l,"data-ow":"setup-next",children:u(n,"Next","Siguiente")})',
    'a.jsx(Md,{onClick:()=>obzGo("setupFeed"),disabled:l,"data-ow":"setup-next",children:u(n,"Skip for now","Omitir por ahora")})')
rep('a.jsx(Md,{onClick:obzEnd,disabled:l,"data-ow":"setup-next",children:u(n,"Next","Siguiente")})',
    'a.jsx(Md,{onClick:obzEnd,disabled:l,"data-ow":"setup-next",children:u(n,"Skip for now","Omitir por ahora")})')
# D phone consent + verify later
rep('a.jsx(gt,{onClick:Ge,disabled:!Qe,children:s("continue")}),',
    'a.jsx(gt,{onClick:Ge,disabled:!Qe,children:s("continue")}),a.jsx("p",{"data-ow":"sms-consent",className:"px-1 text-xs leading-relaxed opacity-70",children:u(n,"By continuing you agree to get a one-time verification text and a few account texts from One World. Message and data rates may apply. Reply STOP to opt out, HELP for help.","Al continuar acepta recibir un SMS de verificación y algunos mensajes de su cuenta de One World. Pueden aplicar tarifas. Responda STOP para cancelar, HELP para ayuda.")}),')
rep('children:Xe>0?`${s("resendIn")} ${Xe}s`:s("resend")}),a.jsx(Lt,{})]}),o==="name"',
    'children:Xe>0?`${s("resendIn")} ${Xe}s`:s("resend")}),a.jsx(Md,{onClick:async()=>{p(null),c(!0);const ze=await ht({phone:H()});if(c(!1),ze){p(ze);return}se("name")},disabled:l,"data-ow":"sms-later",children:u(n,"No text yet? Continue and verify later","¿No llegó el SMS? Continúe y verifique después")}),a.jsx(Lt,{})]}),o==="name"')
open(P,'w').write(s)
print('ok')
