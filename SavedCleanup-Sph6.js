import{s as DB}from"./index-DpAwH6VP.js";
/* Saved places: app-wide sign-out owner. Loaded by the host at boot (one dynamic import) and by SavedHome. One idempotent wipe.
   Policy: on sign-out EVERY cached saved place, its delete queue, its upload queue, sync flag and hidden-recent list are removed from this device, and every in-flight sync of the signed-out session is invalidated (session generation). Edits that were still waiting to upload are discarded with them (privacy first); the Saved screen warns while any are waiting. */
const PFX=["ow_sp_saved_v1_","ow_sp_saved_del_v1_","ow_sp_saved_sync_v1_","ow_sp_saved_out_v1_","ow_sp_hid_"];
function owSpGen(){try{return Number(window.__owSpGen)||0}catch{return 0}}
function owSpWipe(){try{window.__owSpGen=owSpGen()+1}catch{}try{for(const k of Object.keys(localStorage))if(PFX.some(p=>k.indexOf(p)===0))localStorage.removeItem(k)}catch{}try{window.dispatchEvent(new Event("ow-sp-signout"))}catch{}}
try{if(typeof window!=="undefined"&&!window.__owSpClean){window.__owSpClean=1;
DB.auth.onAuthStateChange(ev=>{if(ev==="SIGNED_OUT")owSpWipe()});
/* Signed out while the app was closed: nothing may remain. Only a clean read that says "no session" counts (an offline refresh failure is not a sign-out). */
DB.auth.getSession().then(r=>{if(r&&!r.error&&r.data&&!r.data.session&&(typeof navigator==="undefined"||navigator.onLine!==!1))owSpWipe()}).catch(()=>{})}}catch{}

/* SAVEDPLACES6: the pending-loss confirmation now lives in the host sign-out action (OWSPpre); this module only wipes. */
export{owSpWipe,owSpGen};
