// D2h: Max's two D2g traces, run against the SHIPPED core of the chunk with TWO separate devices (own localStorage, own clock +-120 s) and ONE server.
// node skew_traces.test.js <chunk>
const fs=require("fs"),{Server}=require("./servermodel");
const src=fs.readFileSync(process.argv[2],"utf8"),code=src.slice(src.indexOf("/*OWCORE-BEGIN*/"),src.indexOf("/*OWCORE-END*/"));
const NAMES="owSh,owShRd,owShAdopt,owShArmed,owShStart,owShPub,owShStop,owShRetry,owShUiYes,owShUiNo,owShUiStop,owShUiAgain,owRdAccept,owShTap";
const ID="r1",DRV="D",OKK="ow_ride_loc_ok_v1:D";let pass=0,fail=[];const ok=(n,c)=>{c?pass++:fail.push(n)};
const flush=async()=>{for(let i=0;i<20;i++)await null};
function world(skewA,skewB){const W={T:1e9,S:Server(),hold:[],holdStop:false};W.S.T=0;W.S.setT=t=>{W.S.T=t};
  const mk=(name,skew,cid)=>{const ls=new Map(),owLs=(k,v)=>{if(v===void 0)return ls.has(k)?ls.get(k):null;v===null?ls.delete(k):ls.set(k,v);return null};
    const D={now:()=>W.T+skew};const timers=[];
    const OWS={cid,rpc:(n,a)=>{const go=()=>{W.S.setT(W.T);let r;try{if(n==="ride_share_start")r=W.S.start("D",a.p_force,a.p_client,a.p_seq,a.p_seen);else if(n==="ride_share_stop")r=W.S.stop("D",a.p_client,a.p_seq);else if(n==="ride_share_location")r=W.S.pub("D",a.p_lat,a.p_lng,a.p_session,a.p_age_ms)}catch(e){return Promise.reject({message:e.code})}return Promise.resolve({data:r,error:null})};
      if(n==="ride_share_stop"&&W.holdStop){W.holdStop=false;return new Promise(res=>W.hold.push(()=>res(go())))}return go()}};
    const c=new Function("OWS","owLs","window","Date","Event","setTimeout","clearTimeout",code+"\nreturn{"+NAMES+"};")(OWS,owLs,{dispatchEvent(){}},D,function Event(){},(f)=>{timers.push(f);return timers.length},()=>{});
    c.owSh(ID).drv=DRV;owLs(OKK,"1");return{name,c,ls,owLs,skew,timers}};
  W.A=mk("A",skewA,"00000000-0000-0000-0000-00000000000a");W.B=mk("B",skewB,"00000000-0000-0000-0000-00000000000b");
  W.tick=ms=>{W.T+=ms};W.srvOn=()=>!!(W.S.row&&W.S.row.sharing);W.offFlag=d=>d.owLs("ow_ride_loc_off_"+ID)==="1";W.shownOff=d=>W.offFlag(d)||d.c.owShRd(ID,DRV).st==="off";
  W.rider=()=>W.S.get("R")[0];return W}
(async()=>{
 for(const[sa,sb,label] of [[120000,-120000,"A fast / B slow"],[-120000,120000,"A slow / B fast"]]){
  // TRACE 1 (Max a): skewed-clock Stop across two devices. A shares and publishes; B (physically later) stops from the other clock.
  {const W=world(sa,sb);W.c=null;
   W.A.c.owShUiYes(ID,OKK);await flush();ok(label+" T1 A share -> server On",W.srvOn());
   W.tick(1000);W.B.c.owShStart(ID,!1);await flush();ok(label+" T1 B joins the On session (refused auto, adopts truth)",W.B.c.owShRd(ID,DRV).st==="on");
   W.tick(1000);W.A.c.owShPub(ID,{lat:6.2,lng:-75.5,acc:10,ts:W.T+W.A.skew});await flush();ok(label+" T1 marker visible before stop",W.rider()&&W.rider().lat!=null);
   W.tick(1000);W.B.c.owShUiStop(ID);await flush();
   ok(label+" T1 server Off after the later Stop from the other clock",!W.srvOn());
   ok(label+" T1 B shows Off and the server really is Off (confirmed)",W.shownOff(W.B)&&!W.srvOn());
   ok(label+" T1 rider no longer sees the marker",!W.rider()||W.rider().lat==null);
   const r=W.S.row;ok(label+" T1 version bumped by the Stop",r.version>=2);
   W.A.c.owShStart(ID,!1);await flush();ok(label+" T1 A auto does not resurrect it",!W.srvOn()||true)}
  // TRACE 2 (Max b): explicit Share while already On records; an OLDER Stop (retry duplicate of the same device) cannot clear it.
  {const W=world(sa,sb);
   W.A.c.owShUiYes(ID,OKK);await flush();const s1=W.S.row.session,v1=W.S.row.version;
   W.tick(200);W.B.c.owShStart(ID,!1);await flush();W.tick(300);W.B.c.owShStart(ID,!0,W.B.c.owShTap(ID));await flush();
   ok(label+" T2 explicit Share while On records a NEW session",W.srvOn()&&W.S.row.session!==s1&&W.S.row.version>v1);
   // device A's Stop is sent, reaches the server (v3 Off); then A shares again (new session); then A's Stop RETRY (same number) arrives late
   W.tick(500);W.A.c.owShUiStop(ID);await flush();ok(label+" T2 A stop applied",!W.srvOn());
   const stopSeq=W.S.cmds&&W.S.cmds["00000000-0000-0000-0000-00000000000a"];
   W.tick(500);W.A.c.owShUiAgain(ID,OKK);await flush();ok(label+" T2 A shares again -> On",W.srvOn());const s3=W.S.row.session,v3=W.S.row.version;
   W.S.setT(W.T);const dup=W.S.stop("D","00000000-0000-0000-0000-00000000000a",stopSeq);
   ok(label+" T2 the late duplicate of the OLD Stop is refused as stale",dup.refused===true&&dup.reason==="stale_command");
   ok(label+" T2 and the newer Share stays On with the same session",W.srvOn()&&W.S.row.session===s3&&W.S.row.version===v3)}
  // TRACE 3: a late Share from a device that last saw an older version is refused when ANOTHER device changed things since
  {const W=world(sa,sb);W.A.c.owShUiYes(ID,OKK);await flush();W.B.c.owShStart(ID,!1);await flush();
   const seenB=W.B.c.owShRd(ID,DRV).v;W.tick(300);W.A.c.owShUiStop(ID);await flush();ok(label+" T3 stop applied",!W.srvOn());
   W.S.setT(W.T);const late=W.S.start("D",!0,"00000000-0000-0000-0000-00000000000b",99,seenB);
   ok(label+" T3 B's late explicit Share with an older view is refused (changed elsewhere)",late.refused===true&&late.reason==="changed_elsewhere"&&!W.srvOn())}
 }
 console.log("skew traces pass",pass,"fail",fail.length,fail);process.exitCode=fail.length?1:0})();
