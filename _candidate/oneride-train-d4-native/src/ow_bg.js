/* ---- D4: native background location. In the Android/iOS app (Capacitor) with the BackgroundGeolocation plugin installed, the ride location keeps
 publishing while the app is behind Waze / screen off. Android: foreground service of type location with a persistent notice. iOS: background location mode.
 Everywhere else (browser, installed app WITHOUT the plugin = every app released before this one) nothing changes: owGeoWatchFg is the old watch. ---- */
let owBgN=0,owBgQ=Promise.resolve(),owBgCur=null;
function owBgOn(){return owBgN>0}
function owBgPlugin(){try{const C=window.Capacitor;if(!C||typeof C.isNativePlatform!=="function"||!C.isNativePlatform())return null;
if(typeof C.isPluginAvailable==="function"&&!C.isPluginAvailable("BackgroundGeolocation"))return null;
const p=(C.Plugins&&C.Plugins.BackgroundGeolocation)||(typeof C.registerPlugin==="function"?C.registerPlugin("BackgroundGeolocation"):null);
return p&&typeof p.start==="function"&&typeof p.stop==="function"?p:null}catch{return null}}
function owBgPt(l){return l&&Number.isFinite(l.latitude)&&Number.isFinite(l.longitude)&&Math.abs(l.latitude)<=90&&Math.abs(l.longitude)<=180?{lat:l.latitude,lng:l.longitude,acc:Number.isFinite(l.accuracy)?l.accuracy:null}:null}
function owBgDenied(e){return/NOT_AUTHORIZED|PERMISSION|denied/i.test(String(e&&e.code||"")+" "+String(e&&e.message||""))}
/* start/stop go through ONE queue so a re-run (stop then start) can never be reordered; the plugin has one callback, routed to the newest watcher only */
function owGeoWatchBg(bg,onPos,onErr,lang,fallback){let stopped=!1,fb=null;owBgN++;
const q=f=>{owBgQ=owBgQ.then(f).catch(()=>{})},
h=(l,e)=>{if(stopped)return;if(e){onErr&&onErr({code:owBgDenied(e)?1:2});return}const v=owBgPt(l);v&&onPos(v)},
es=lang!=="en";
q(async()=>{if(stopped)return;owBgCur=h;
try{await bg.start({backgroundTitle:es?"OneRide: compartiendo su ubicación":"OneRide: sharing your location",backgroundMessage:es?"Solo durante este viaje. Abra la app para detenerlo.":"Only during this ride. Open the app to stop.",requestPermissions:!0,stale:!1,distanceFilter:0,minIntervalMs:5e3},(l,e)=>{const c=owBgCur;c&&c(l,e)})}
catch(e){if(owBgCur===h)owBgCur=null;if(stopped)return;if(owBgDenied(e)){onErr&&onErr({code:1});return}fb=fallback()}});
return()=>{if(stopped)return;stopped=!0;owBgN--;
q(async()=>{if(owBgCur===h)owBgCur=null;try{await bg.stop()}catch{}});
if(fb){try{fb()}catch{}fb=null}}}
function owGeoWatch(onPos,onErr,lang){const bg=owBgPlugin();return bg?owGeoWatchBg(bg,onPos,onErr,lang,()=>owGeoWatchFg(onPos,onErr)):owGeoWatchFg(onPos,onErr)}
