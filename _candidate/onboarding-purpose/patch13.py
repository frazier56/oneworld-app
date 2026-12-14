P='/tmp/onb/index-DpAwH6VP.js'
s=open(P).read()
def rep(a,b,cnt=1):
    global s
    assert s.count(a)==cnt,(a[:90],s.count(a)); s=s.replace(a,b)
# state: completion already recorded
rep('[obzPhBusy,obzSPhBusy]=m.useState(!1),','[obzPhBusy,obzSPhBusy]=m.useState(!1),[obzDn,obzSDn]=m.useState(!1),')
# reload of a completed account: restore name, stored city, consent as done
rep('if(!tt.is_required||tt.is_complete){const obzZ=obzGet(ae.id);if(obzZ)return obzSS(obzZ.sel),obzZ.step;return window.location.replace(va(t)),null}',
    'if(!tt.is_required||tt.is_complete){const obzZ=obzGet(ae.id);if(obzZ){const obzN=(((tt.full_name)||"")+"").trim().split(/\\s+/).filter(Boolean);obzN.length>=2&&(he(obzN[0]),G(obzN.slice(1).join(" ")));let obzCn="";try{obzCn=sessionStorage.getItem("ow-onboarding-location:"+ae.id)||""}catch{}const obzSv=(((tt.location)||"")+"").trim();window.__obzL0=obzSv,De(obzCn||obzSv),Q(!0),obzSDn(!0);return obzSS(obzZ.sel),obzZ.step}return window.location.replace(va(t)),null}')
# Finish on an already-completed Location: never complete twice
rep('$e=async()=>{if(!Re.trim()){',
    '$e=async()=>{if(obzDn){p(null);const obzL=Re.trim();if(obzL&&obzL!==(window.__obzL0||"")){c(!0);const{error:obzE}=await C.from("profiles").update({location:obzL}).eq("id",y.current);if(c(!1),obzE){p(Fe(obzE));return}window.__obzL0=obzL}obzGo("intent");return}if(!Re.trim()){')
rep('obzSet(ae.id,"intent",[]),obzSS([]),se("intent")},K=',
    'obzSDn(!0),window.__obzL0=Re.trim(),obzSet(ae.id,"intent",[]),obzSS([]),se("intent")},K=')
rep('o==="location"&&Re.trim()&&Z&&$e())},','o==="location"&&(obzDn||Re.trim()&&Z)&&$e())},')
rep('a.jsx(gt,{onClick:$e,disabled:!Re.trim()||!Z,children:s("finish")})','a.jsx(gt,{onClick:$e,disabled:!obzDn&&(!Re.trim()||!Z),children:s("finish")})')
# media: remember committed items per upload, never send them again
rep('obzRest=[];for(const obzIt of obzPh){if(obzCx())break;let obzOk=!1;',
    'obzRest=[],obzCm=window.__obzCm||(window.__obzCm=new WeakSet);for(const obzIt of obzPh){if(obzCx())break;if(obzCm.has(obzIt.f))continue;let obzOk=!1;')
rep('obzOk||obzRest.push(obzIt)}if(obzSPhBusy(!1),obzCx())return;',
    'obzOk?obzCm.add(obzIt.f):obzRest.push(obzIt)}if(obzSPhBusy(!1),obzCx()){obzSPh(obzP2=>obzP2.filter(obzQ2=>!obzCm.has(obzQ2.f)));return}')
open(P,'w').write(s)
print('ok')
