// Reference model of the D2h server (mirrors 20261216f_oneride_train_d2h.sql line for line). Time is explicit (ms). Sessions are small integers.
function Server(opt={}){
  const S={T:0,nextSess:1,row:null,point:null,ride:{status:"booked",booked:"D",onWay:true},history:{},log:[]};
  const err=(code,msg)=>{const e=new Error(msg);e.code=code;throw e};
  const open=()=>S.ride.status==="in_progress"||(S.ride.status==="booked"&&S.ride.onWay);
  const rec=()=>{if(S.row)S.history[S.row.version]={state:S.row.sharing?"on":"off",session:S.row.sharing?S.row.session:null,startedAt:S.row.started}};
  const age=()=>S.row&&S.row.sharing&&S.row.started!=null?S.T-S.row.started:null;
  const verdict=(extra={})=>({state:S.row.sharing?"on":"off",session:S.row.sharing?S.row.session:null,version:S.row.version,session_age_ms:age(),...extra});
  // D2h: arrival order is truth. Share/Stop are unconditional (arrival order); only a duplicate/older command of the SAME client (its own counter) is ignored.
  S.cmds={};
  const stale=(client,seq)=>client!=null&&seq!=null&&S.cmds[client]!==undefined&&seq<=S.cmds[client];
  const record=(client,seq)=>{if(client!=null&&seq!=null)S.cmds[client]=Math.max(S.cmds[client]===undefined?-Infinity:S.cmds[client],seq)};
  S.start=(uid,force,client,seq,seen)=>{
    if(uid==null)err("42501","sign in first");
    if(S.ride.booked!==uid)err("42501","not your ride");
    if(!open())err("55000","location sharing is not open for this ride");
    if(!S.row)S.row={driver:uid,sharing:false,session:null,started:null,version:0,lastClient:null};
    const s=S.row;
    if(force&&stale(client,seq)&&opt.mut!=="nostale")return verdict({refused:true,reason:"stale_command"});
    const other=s.driver!==uid;
    if(force){
      if(!other&&seen!=null&&s.version>seen&&s.lastClient!==client&&opt.mut!=="nocas")return verdict({refused:true,reason:"changed_elsewhere"});
      const n=S.nextSess++;Object.assign(s,{driver:uid,sharing:true,session:n,started:S.T,version:s.version+1,lastClient:client==null?null:client});S.point=null;record(client,seq);rec();return verdict()}
    if(!other&&(seen==null||seen!==s.version)&&opt.mut!=="noautocas")return verdict({refused:true,reason:"changed"});
    if(s.version===0){const n=S.nextSess++;Object.assign(s,{sharing:true,session:n,started:S.T,version:1,lastClient:client==null?null:client});rec();return verdict()}
    if(other){const n=S.nextSess++;Object.assign(s,{driver:uid,sharing:true,session:n,started:S.T,version:s.version+1,lastClient:client==null?null:client});S.point=null;rec();return verdict()}
    if(s.sharing&&s.session==null){const n=S.nextSess++;Object.assign(s,{session:n,started:S.T,version:s.version+1,lastClient:client==null?null:client});rec();return verdict()}
    return verdict()};
  S.stop=(uid,client,seq)=>{
    if(uid==null)err("42501","sign in first");
    if(S.ride.booked!==uid){if(!(S.row&&S.row.driver===uid))return null}
    else if(!S.row)S.row={driver:uid,sharing:false,session:null,started:null,version:0,lastClient:null};
    const s=S.row;
    if(!s||s.driver!==uid)return{state:"off",session:null,version:s?s.version:0,session_age_ms:null};
    if(stale(client,seq)&&opt.mut!=="nostale")return verdict({refused:true,reason:"stale_command"});
    Object.assign(s,{sharing:false,session:null,started:null,version:s.version+1,lastClient:client==null?null:client});S.point=null;record(client,seq);rec();
    return{state:"off",session:null,version:s.version,session_age_ms:null}};
  // D2i: read-only state for the booked driver (no side effects)
  S.state=(uid)=>{if(uid==null)err("42501","sign in first");if(S.ride.booked!==uid)err("42501","not your ride");
    if(!S.row||S.row.driver!==uid)return{state:"off",session:null,version:0,session_age_ms:null};return verdict()};
  S.pub=(uid,lat,lng,session,ageMs)=>{
    if(uid==null)err("42501","sign in first");
    if(S.ride.booked!==uid)err("42501","not your ride");
    if(!open())err("55000","location sharing is not open for this ride");
    if(lat==null||lng==null||lat<-90||lat>90||lng<-180||lng>180)err("22023","bad location");
    const s=S.row&&S.row.driver===uid?S.row:null;
    if(!s||!s.sharing)return{accepted:false,reason:"off",state:"off",session:null,version:s?s.version:0,session_age_ms:null};
    const a=S.T-s.started;
    if(session==null||s.session!==session)return{accepted:false,reason:"stale_session",state:"on",session:s.session,version:s.version,session_age_ms:a};
    let reason=null,acq=null;
    if(ageMs==null||ageMs<0)reason="no_fix_time";else{acq=S.T-ageMs;if(acq<s.started&&opt.mut!=="srvage")reason="fix_before_session"}
    if(reason)return{accepted:false,reason,state:"on",session:s.session,version:s.version,session_age_ms:a};
    const p=S.point,np={lat,lng,updated:S.T,session,acquired:acq};
    if(!p)S.point=np;else if(p.session!==session||(acq>(p.acquired==null?-Infinity:p.acquired)&&p.updated<S.T-2000))S.point=np;
    return{accepted:true,state:"on",session:s.session,version:s.version,session_age_ms:a}};
  S.get=(uid)=>{
    if(uid==null)err("42501","sign in first");
    if(uid!==S.ride.booked&&uid!=="R")err("42501","not your ride");
    if(!(S.ride.status==="booked"||S.ride.status==="in_progress"))return[];
    const s=S.row;
    if(!s||!s.sharing||s.session==null||s.driver!==S.ride.booked)return[{lat:null,lng:null,updated_at:null,eta_min:null,server_now:S.T,version:s?s.version:0,session:null}];
    const p=S.point;
    if(!p||p.session!==s.session)return[{lat:null,lng:null,updated_at:null,eta_min:null,server_now:S.T,version:s.version,session:s.session}];
    return[{lat:p.lat,lng:p.lng,updated_at:p.updated,eta_min:null,server_now:S.T,version:s.version,session:s.session}]};
  S.endRide=(st="completed")=>{S.ride.status=st;if(S.row&&(S.row.sharing||S.row.session!=null)){Object.assign(S.row,{sharing:false,session:null,started:null,version:S.row.version+1,lastClient:null});rec()}S.point=null};
  S.changeDriver=(d)=>{const old=S.ride.booked;S.ride.booked=d;if(S.row&&(S.row.sharing||S.row.session!=null)){Object.assign(S.row,{sharing:false,session:null,started:null,version:S.row.version+1,lastClient:null});rec()}S.point=null};
  S.snap=()=>JSON.stringify([S.T,S.nextSess,S.row,S.point,S.ride,S.history,S.cmds]);
  S.restore=(j)=>{const[T,n,r,p,rd,h,cm]=JSON.parse(j);S.T=T;S.nextSess=n;S.row=r;S.point=p;S.ride=rd;S.history=h;S.cmds=cm};
  return S}
module.exports={Server};
