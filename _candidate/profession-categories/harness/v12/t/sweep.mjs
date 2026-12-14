import {makeC,sql} from "./pgc.mjs";import {load,mirror,u} from "./lib.mjs";import {guided} from "./guided.mjs";
const SNIP=process.env.SNIP,ENTRY=process.env.ENTRY,DB=process.env.DB||"t10",N=+(process.env.N||1500),SEED=+(process.env.SEED||12345);
let s=SEED>>>0;const rnd=()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const pick=a=>a[Math.floor(rnd()*a.length)];
const TITLES=["Electrician","Photographer","Fotógrafo","Chef","Odontólogo","Plumber","Odd Job","Therapist","","Zzz","DJ"];
const REAL=["food","home","photo","dental","transport","wellness","music"];
const U="s1";let bad=0,fails=[];const counts={seq:0,steps:0,locks:0,intentSaves:0,guidedSteps:0,pending:0};
const row=async()=>(await sql(DB,"select job_title,profession_category cat,profession_category_manual man,profession_category_stale stale from public.profiles where id=$1",[U]))[0];
const fail=(seq,msg,...x)=>{bad++;if(fails.length<12)fails.push({msg,seq,x})};
for(let q=0;q<N;q++){
  const lang=pick(["en","co"]);const cat0=pick([null,"other",...REAL,...REAL]);const t0=pick(TITLES);const man0=cat0&&cat0!=="other"?rnd()<.6:false;const stale0=!man0&&rnd()<.3;
  await sql(DB,"delete from public.profiles where id=$1",[U]);await sql(DB,"insert into public.profiles(id,job_title,profession_category,profession_category_manual,profession_category_stale) values($1,$2,$3,$4,$5)",[U,t0,cat0,man0,stale0]);
  let locked=man0&&cat0&&cat0!=="other"?cat0:null;if(locked)counts.locks++;const log=[`init ${cat0}/${man0}/${t0}`];
  const devs=[];const pools=[];
  const mk=()=>{const kind=rnd()<.3?"guided":"std";const mode=pick(["ok","ok","denied","transient","pending"]);const o={};
    if(mode==="denied")o.denyReadCat=true;if(mode==="transient")o.readErr={code:"NETWORK",message:"fetch failed"};if(mode==="pending"){o.readDelay=40;counts.pending++}
    const C=makeC(DB);Object.assign(C._st,o);pools.push(C._pool);const M=load(SNIP,C);const d={kind,mode,C,M,intent:undefined,ready:false};
    if(kind==="std"){d.E=mirror(M,C,U,lang,"v10")}else{d.G=guided(ENTRY,M,C,U,lang,u)}return d};
  const steps=1+Math.floor(rnd()*6);
  try{for(let k=0;k<steps;k++){counts.steps++;
    let d=devs.length&&rnd()<.6?pick(devs):(devs.push(mk()),devs[devs.length-1]);if(d.kind==="guided")counts.guidedSteps++;
    log.push(`${d.kind}/${d.mode}`);
    if(!d.ready){d.ready=true;if(d.kind==="std"){await d.E.loadStart();if(d.mode!=="pending")await d.E.S.loaded}else{if(d.mode==="pending"){d.G.load();await new Promise(r=>setTimeout(r,5))}else await d.G.load()}}
    const ops=1+Math.floor(rnd()*3);let saved=false,wDenied=false;
    for(let o=0;o<ops;o++){const r=rnd();
      if(r<.45){const t=pick(TITLES);log.push("type:"+t);(d.E||d.G).type(t)}
      else if(r<.7){const c=pick([...REAL,"other",null]);log.push("pick:"+c);(d.E||d.G).pick(c);d.intent=c||"unlock"}
      else{ // save
        wDenied=rnd()<.15;d.C._st.denyWriteCat=wDenied;log.push("save"+(wDenied?"(wdenied)":""));
        const before=await row();
        let res=null,adv0=d.G?d.G.advanced:0;if(d.kind==="std"){if(d.mode==="pending")await d.E.S.loaded.catch(()=>{});res=await d.E.save()}else{await d.G.tap()}
        d.C._st.denyWriteCat=false;saved=true;const after=await row();
        {const rep=d.kind==="std"?(res&&res.saved):(d.G.advanced>adv0&&!d.G.msg&&!d.G.P.__xAck),shown=(d.kind==="std"?d.E.S.n.__cat:d.G.P.__cat)||null;if(rep&&shown!==(after.cat||null))fail(q,"I5 UI shows a category that is not the committed row after Saved",shown,after,log);counts.uiChecks=(counts.uiChecks||0)+(rep?1:0)}counts.intentSaves+=d.intent?1:0;
        if(d.intent&&!wDenied){ // explicit intent save: category write was attempted -> persisted exactly as picked, manual for real picks
          if(d.intent!=="unlock"){ if(!(after.cat===d.intent&&after.man===true))fail(q,"I0 explicit pick not persisted manual",d.intent,after,log);else{locked=d.intent;} }
          else{ locked=null }
          d.intent=undefined}
        else if(d.intent&&wDenied){ if(after.cat!==before.cat)fail(q,"write denied but category changed",before,after,log)}
      }}
    if(d.mode==="pending"&&d.E)await d.E.S.loaded.catch(()=>{});
    const after=await row();
    if(locked&&after.cat!==locked&&!(saved&&d.intent===undefined&&false))fail(q,"I1 LOCKED CATEGORY LOST",locked,after,log);
    if(locked&&after.stale)fail(q,"I1b manual row marked stale",after,log);
  }
  // I3 recovery: fresh healthy device, load + save -> not stale, and if not locked and a category exists it matches shown
  if(!locked){const C=makeC(DB);pools.push(C._pool);const M=load(SNIP,C);const E=mirror(M,C,U,lang,"v10");await E.load();const r=await E.save();const a=await row();
    if(!r.saved||a.stale)fail(q,"I3 recovery save did not clear stale",a,log);
    if(r.saved&&(E.S.n.__cat||null)!==(a.cat||null)&&!(E.S.n.__cat===undefined))fail(q,"I2 displayed!=persisted after recovery",E.S.n.__cat,a,log)}
  else{const C=makeC(DB);pools.push(C._pool);const M=load(SNIP,C);const E=mirror(M,C,U,lang,"v10");await E.load();if(E.S.n.__cat!==locked)fail(q,"I4 fresh device does not show locked category",E.S.n.__cat,locked,log);await E.save();const a=await row();if(a.cat!==locked)fail(q,"I4b ordinary save from fresh device lost locked",a,locked,log)}
  }catch(e){fail(q,"EXC "+e.message,log)}
  counts.seq++;await Promise.all(pools.map(p=>p.end().catch(()=>{})));
}
console.log(JSON.stringify(counts));console.log(bad?`SWEEP FAIL ${bad}`:`SWEEP PASS ${counts.seq} sequences, ${counts.steps} steps, 0 violations`);for(const f of fails)console.log(JSON.stringify(f).slice(0,700));process.exit(bad?1:0);
