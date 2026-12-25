/* bc4 (Max's BC1 hold, 24 Dec 2026): "ask all nearby drivers" is confirmed before the form moves on. Every try uses the same request id,
   so a lost answer can never create a second request or a second fan-out (the server call is a set-once flag with least() on the window). */
const RETRY=/^(08|40|53|57|58|XX)/;
export async function owAskAll(sb,id){let why="net";
  for(const d of[0,1e3,2500]){d&&await new Promise(z=>setTimeout(z,d));let x;
    try{x=await Promise.race([Promise.resolve(sb.rpc("ride_request_ask_all",{p_request:id})),new Promise(z=>setTimeout(()=>z({error:{code:"timeout"}}),5e3))])}catch{x={error:{code:""}}}
    if(x&&!x.error){const j=Array.isArray(x.data)?x.data[0]:x.data;if(j&&j.ok===true)return{k:"ok",drivers:j.drivers,due:j.due_at||null};if(j&&j.ok===false)return{k:j.reason==="closed"?"closed":"refused",why:String(j.reason||"")};why="empty";continue}
    const c=String(x&&x.error&&x.error.code||"");if(/^[0-9A-Z]{5}$/.test(c)&&!RETRY.test(c))return{k:"refused",why:c};if(/^PGRST/.test(c)&&!/^PGRST00/.test(c))return{k:"refused",why:c};why=c||"net"}
  return{k:"pending",why}}
