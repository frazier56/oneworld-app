const owGeoCache=new Map;
function owGeo(label,region){const k=String(label||"").trim().toLowerCase();if(!k)return Promise.resolve(null);const hit=owGeoCache.get(k);if(hit&&(hit.v||Date.now()-hit.t<6e4))return Promise.resolve(hit.v);
return Promise.race([D().then(g=>new g.maps.Geocoder().geocode({address:String(label).trim(),...(region?{region:String(region).toLowerCase()}:{})})).then(res=>{const r=res&&res.results&&res.results[0],l=r&&r.geometry&&r.geometry.location,lat=l&&(typeof l.lat==="function"?l.lat():l.lat),lng=l&&(typeof l.lng==="function"?l.lng():l.lng);return Number.isFinite(lat)&&Number.isFinite(lng)?{lat,lng}:null}),new Promise(z=>setTimeout(()=>z(null),4e3))]).catch(()=>null).then(v=>{owGeoCache.set(k,{v,t:Date.now()});return v})}
function owHav(p,q){const R=6371,r=x=>x*Math.PI/180,dl=r(q.lat-p.lat),dn=r(q.lng-p.lng),h=Math.sin(dl/2)**2+Math.cos(r(p.lat))*Math.cos(r(q.lat))*Math.sin(dn/2)**2;return 2*R*Math.asin(Math.min(1,Math.sqrt(h)))}
/* Estimate when Google can't answer: straight-line km x 1.4 for roads, 25 km/h city speed. Marked est:true so the screen says "estimate". */
function owEst(c,s,i,region){return Promise.all([c,...i,s].map(x=>owGeo(x,region))).then(pts=>{if(pts.length<2||pts.some(p=>!p))return null;let km=0;for(let z=1;z<pts.length;z++)km+=owHav(pts[z-1],pts[z]);km*=1.4;if(!(km>0))return null;return{km,minutes:Math.max(1,Math.round(km/25*60)),est:!0}}).catch(()=>null)}
/* Traffic is claimed ONLY when every leg carries duration_in_traffic. A successful answer with any leg missing it is an ordinary-speed result: est:true so the label and the price say estimate (Max hold D3 611bc952, class: label claims live data the provider did not give). */
function owLegs(res){const g=(res&&res.routes&&res.routes[0]&&res.routes[0].legs)||[],m=g.reduce((M,w)=>M+((w.distance&&w.distance.value)||0),0),s=g.reduce((M,w)=>{const d=w.duration_in_traffic||w.duration;return M+((d&&d.value)||0)},0),tr=g.length>0&&g.every(w=>w.duration_in_traffic&&w.duration_in_traffic.value>0);return m>0?{km:m/1e3,minutes:Math.round(s/60),...(tr?{}:{est:!0})}:null}
function q(e,r,a,t,region){const c=((e&&e.label)||"").trim(),s=((a&&a.label)||"").trim(),i=r.map(p=>p.label&&p.label.trim()).filter(Boolean),m=Math.max(Date.now()+6e4,t?new Date(t).getTime():0),o=c&&s?`${G(c,i,s)}@${Math.round(m/9e5)}`:"",[d,l0]=v.useState(()=>({k:o,v:o?f.get(o):null})),l=x=>l0({k:o,v:x});
v.useEffect(()=>{if(!o){l(null);return}if(f.has(o)){l(f.get(o));return}let live=!0,done=!1;l(void 0);
const slow=setTimeout(()=>{if(done)return;owEst(c,s,i,region).then(x=>{if(live&&!done)l(x)})},8e3);
D().then(u=>new u.maps.DirectionsService().route({origin:c,destination:s,travelMode:u.maps.TravelMode.DRIVING,waypoints:i.map(g=>({location:g,stopover:!0})),drivingOptions:{departureTime:new Date(m),trafficModel:"bestguess"}})).then(res=>{done=!0;clearTimeout(slow);const N=owLegs(res);f.set(o,N);if(live)l(N)}).catch(x=>{done=!0;clearTimeout(slow);
const code=String(x&&(x.code||x.status)||"")+" "+String(x&&x.message||"");
if(/ZERO_RESULTS|NOT_FOUND/.test(code)){f.set(o,null);if(live)l(null);return}
owEst(c,s,i,region).then(z=>{if(live)l(z)})});
return()=>{live=!1;clearTimeout(slow)}},[o]);
return d.k===o?d.v:o?f.has(o)?f.get(o):void 0:null}
