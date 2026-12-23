import { s as sb } from "./index-DpAwH6VP.js";
/* bg1 (Lee, 23 Dec 13:56): the driver's place on the map no longer belongs to one page. One publisher for the whole app: it keeps going while the
   driver moves between screens, and starts again by itself after a reload. In a browser it still pauses when One World is not on the screen.
   The installed app with the location part (OwDriverLocation) takes over and also works with the screen off. */
export const NOTICE = 1, LIVE_NOTICE = 1;
const SKEW = 2500, first = (d) => (Array.isArray(d) ? d[0] : d) || null;
const dist = (a, b) => { const m = Math.cos((a.lat * Math.PI) / 180); return { x: (b.lng - a.lng) * m * 111320, y: (b.lat - a.lat) * 111320 }; };
const devId = () => {
  try {
    let d = localStorage.getItem("ow-pdm-dev");
    if (!d || d.length < 8) { d = "w" + Array.from(crypto.getRandomValues(new Uint8Array(12))).map((b) => b.toString(16).padStart(2, "0")).join(""); localStorage.setItem("ow-pdm-dev", d); }
    return d;
  } catch { return "w" + Math.random().toString(16).slice(2).padEnd(16, "0"); }
};
let owWl = null, owWlWant = !1;
const owAwake = (y) => {
  owWlWant = !!y;
  try {
    if (!y) { const w = owWl; owWl = null; w && w.release && w.release().catch(() => {}); return; }
    if (owWl || !navigator.wakeLock) return;
    owWl = { release: null };
    navigator.wakeLock.request("screen").then((w) => { if (!owWlWant) { owWl = null; return void w.release().catch(() => {}); } owWl = w; w.addEventListener && w.addEventListener("release", () => { if (owWl === w) owWl = null; }); }, () => { owWl = null; });
  } catch { owWl = null; }
};
/* compass heading without any permission prompt. iPhone needs a prompt for this, so iPhone uses the GPS course only. */
const OWCMP = { h: null, at: 0, no: !1 };
try {
  if (typeof window !== "undefined" && typeof DeviceOrientationEvent !== "undefined" && typeof DeviceOrientationEvent.requestPermission !== "function")
    window.addEventListener("deviceorientationabsolute", (ev) => { if (ev && ev.absolute && Number.isFinite(ev.alpha)) { OWCMP.h = (360 - ev.alpha) % 360; OWCMP.at = Date.now(); } }, { passive: !0 });
} catch {}

export const P = { uid: null, on: !1, hb: "idle", lst: "", lv: null, native: !1, subs: new Set() };
const s = { lease: null, seq: 0, fix: null, watch: null, timer: null, retry: null, gen: 0, blocked: !1, stops: new Map(), stopTimer: null, sent: null, asking: !1 };
const set = (k, v) => { if (P[k] !== v) { P[k] = v; P.subs.forEach((f) => { try { f(); } catch {} }); } };
const ck = () => "ow-pdm-c:" + P.uid;
const rd = () => { try { return !!P.uid && localStorage.getItem(ck()) === String(NOTICE); } catch { return !1; } };
export const bgPlugin = () => { try { const c = window.Capacitor; return (c && c.isNativePlatform && c.isNativePlatform() && c.isPluginAvailable && c.isPluginAvailable("OwDriverLocation") && c.Plugins && c.Plugins.OwDriverLocation) || null; } catch { return null; } };

function flush() {
  clearTimeout(s.stopTimer); s.stopTimer = null;
  if (!s.stops.size) return;
  [...s.stops.keys()].forEach((l) => {
    const n = (s.stops.get(l) || 0) + 1; s.stops.set(l, n);
    const bad = () => n >= 5 && s.stops.delete(l);
    Promise.resolve(sb.rpc("ride_driver_map_stop", { p_lease: l })).then((r) => (r && r.error ? bad() : s.stops.delete(l)), bad);
  });
  s.stopTimer = setTimeout(flush, 20000);
}
function stopLease(l) {
  if (!l) return;
  s.stops.set(l, 0);
  const later = () => { clearTimeout(s.stopTimer); s.stopTimer = setTimeout(flush, 5000); };
  Promise.resolve(sb.rpc("ride_driver_map_stop", { p_lease: l })).then((r) => (r && r.error ? later() : s.stops.delete(l)), later);
}
/* retire the publisher: new generation, no timer, no watch, no retained sample, lease stopped (or queued for stop) */
export function stop(quiet) {
  s.gen++;
  clearInterval(s.timer); clearTimeout(s.retry); s.timer = s.retry = null;
  if (s.watch != null && navigator.geolocation) navigator.geolocation.clearWatch(s.watch);
  s.watch = s.fix = s.sent = null; s.asking = !1;
  owAwake(!1); set("lst", "");
  if (P.native) { const b = bgPlugin(); try { b && Promise.resolve(b.stop()).catch(() => {}); } catch {} set("native", !1); }
  const l = s.lease; s.lease = null; stopLease(l);
  quiet || set("hb", "idle");
}
function loss(why) { s.blocked = !0; stop(!0); set("hb", why === "server" ? "paused" : "denied"); }
const same = async (my) => { try { const r = await sb.auth.getSession(); const u = r && r.data && r.data.session && r.data.session.user; return my === s.gen && !!u && u.id === P.uid; } catch { return my === s.gen; } };
const again_ = (my, ms) => { clearTimeout(s.retry); s.retry = setTimeout(() => my === s.gen && start(), ms); };

export async function start(seed) {
  if (!P.on || (s.blocked && !seed)) return;
  stop(!0);
  const my = s.gen;
  flush();
  if (!navigator.geolocation) return set("hb", "nogps");
  set("hb", "start");
  s.fix = seed || null;
  try {
    if (!(await same(my))) return void (my === s.gen && set("hb", "idle"));
    const b = bgPlugin();
    if (b && b.start) { if (await startNative(b, my)) return; if (my !== s.gen) return; }
    const r = await sb.rpc("ride_driver_map_lease_start", { p_device: devId(), p_mode: "foreground", p_permission: "while_in_use", p_notice_version: NOTICE }), o = first(r && r.data);
    if (my !== s.gen) { if (o && o.ok && o.lease_id) stopLease(o.lease_id); return; } /* late reply from a retired publisher: if it opened a lease, close it now */
    if (!okLease(r, o, my)) return;
    s.lease = o.lease_id; s.seq = Number(o.seq) || 0;
    s.watch = navigator.geolocation.watchPosition(
      (p) => {
        if (my !== s.gen) return;
        const ts = Number(p.timestamp);
        if (P.lv === !0 && s.fix && Number.isFinite(ts) && ts > 0 && ts <= s.fix.at) return; /* an older reading never replaces a newer one */
        s.fix = { sp: Number.isFinite(p.coords.speed) && p.coords.speed >= 0 ? p.coords.speed : null, hd: Number.isFinite(p.coords.heading) && Number(p.coords.speed) > 0.5 ? p.coords.heading : OWCMP.at && Date.now() - OWCMP.at < 5000 ? OWCMP.h : null, lat: p.coords.latitude, lng: p.coords.longitude, acc: p.coords.accuracy, at: Number.isFinite(ts) && ts > 0 ? Math.min(ts, Date.now() + SKEW) : Date.now() };
      },
      (e) => { if (my !== s.gen) return; if (e && e.code === 1) loss("os"); else if (P.lv !== !0 || !s.fix || Date.now() - s.fix.at > 15000) set("hb", "gps"); }, /* one missed reading is not a lost signal */
      { enableHighAccuracy: !0, maximumAge: P.lv === !0 ? 2000 : 10000, timeout: 20000 },
    );
    s.timer = setInterval(() => void beat(my), P.lv === !0 ? 4000 : 20000);
    setTimeout(() => void beat(my), 2500);
  } catch { if (my === s.gen) { set("hb", "error"); again_(my, 60000); } }
}
function okLease(r, o, my) {
  if (r && r.error) { set("hb", String(r.error.code || "") === "OW503" ? "disabled" : "error"); again_(my, 60000); return !1; }
  if (o && o.ok) return !0;
  const w = o && o.reason;
  if (w === "no_consent" || w === "no_background_consent") { try { localStorage.removeItem(ck()); } catch {} set("on", !1); set("hb", "idle"); }
  else if (w === "disabled") set("hb", "disabled");
  else if (w === "not_online") { set("hb", "offline"); again_(my, 120000); }
  else if (w === "no_vehicle" || w === "not_eligible") set("hb", "noveh");
  else { set("hb", "error"); again_(my, 60000); }
  return !1;
}
/* the installed app: its own service keeps sending with the screen off. The web page only starts it, stops it and shows what it says. */
async function startNative(b, my) {
  try {
    const c = await sb.rpc("ride_driver_map_key_start", { p_device: devId(), p_notice_version: NOTICE }), o = first(c && c.data);
    if (my !== s.gen) { if (o && o.ok && o.lease_id) stopLease(o.lease_id); return !0; }
    if (c && c.error && (c.error.code === "PGRST202" || c.status === 404)) return !1;
    if (!okLease(c, o, my)) return !0;
    s.lease = o.lease_id;
    const r = await b.start({ url: o.url, key: o.key, anon: o.anon, title: document.documentElement.lang === "es" ? "OneRide: está en línea" : "OneRide: you are online", text: document.documentElement.lang === "es" ? "Los pasajeros ven su carro en el mapa." : "Passengers see your car on the map." });
    if (my !== s.gen) return !0;
    if (!r || r.ok === !1) { if (r && r.reason === "permission") { loss("os"); return !0; } const l = s.lease; s.lease = null; stopLease(l); return !1; }
    set("native", !0); set("hb", "live");
    return !0;
  } catch { const l = s.lease; s.lease = null; stopLease(l); return !1; }
}
async function beat(my) {
  const f = s.fix;
  if (my !== s.gen || !s.lease || s.blocked) return;
  const live = P.lv === !0;
  if (live) {
    /* a car standing still: some phones stop reporting, so ask once for a fresh position */
    if (f && Date.now() - f.at > 12000 && !s.asking) {
      s.asking = !0;
      navigator.geolocation.getCurrentPosition((p) => { s.asking = !1; if (my === s.gen) s.fix = { hd: null, sp: 0, lat: p.coords.latitude, lng: p.coords.longitude, acc: p.coords.accuracy, at: Date.now() }; }, () => { s.asking = !1; }, { enableHighAccuracy: !0, maximumAge: 0, timeout: 10000 });
    }
    if (f && s.sent && f.at <= s.sent.at) return Date.now() - f.at > 45000 ? set("hb", "gps") : void 0;
    /* moving: every 4 s. Standing still: every 20 s. */
    if (f && s.sent && Date.now() - s.sent.ms < 19500) { const g = dist(s.sent, f); if (Math.hypot(g.x, g.y) < 8) return; }
  }
  if (!f || Date.now() - f.at > 30000 || f.acc > 500) return set("hb", "gps");
  s.seq += 1;
  try {
    const args = { p_lease: s.lease, p_seq: s.seq, p_lat: f.lat, p_lng: f.lng, p_acc_m: Math.max(0, Math.round(f.acc)), p_client_ts: new Date(f.at).toISOString(), p_permission: "while_in_use" }, hd = f.hd != null && f.hd >= 0 && f.hd < 360.5 ? f.hd : null;
    let b = null;
    if (live) {
      s.sent = { lat: f.lat, lng: f.lng, at: f.at, ms: Date.now() };
      b = await sb.rpc("ride_driver_map_beat3", { ...args, p_heading_deg: hd, p_speed_mps: f.sp });
      if (my !== s.gen) return;
      if (b && b.error && (b.error.code === "PGRST202" || b.status === 404)) return void set("lv", null);
      const v = first(b && b.data);
      if (v && !v.ok && (v.reason === "too_fast" || v.reason === "stale_fix" || v.reason === "stale_seq")) return;
      if (v && v.ok) { if (v.live === "off") set("lv", !1); set("lst", v.live || ""); owAwake(v.live !== "parked" && v.live !== "off"); }
    }
    if (!b && !OWCMP.no && hd != null) { b = await sb.rpc("ride_driver_map_beat2", { ...args, p_heading_deg: hd }); if (b && b.error && (b.error.code === "PGRST202" || b.status === 404)) { OWCMP.no = !0; b = null; } }
    if (!b) b = await sb.rpc("ride_driver_map_beat", args);
    if (my !== s.gen) return;
    const q = first(b && b.data);
    if (b && b.error) return set("hb", "error");
    if (q && q.ok) return set("hb", "live");
    const w = q && q.reason;
    if (w === "lease_superseded") { stop(!0); return set("hb", "other"); }
    if (w === "permission_changed") return loss("server");
    if (w === "lease_expired" || w === "not_eligible") return void start();
    set("hb", w === "outside_market" ? "market" : "gps");
  } catch { my === s.gen && set("hb", "error"); }
}
/* explicit Start after a loss: needs consent now, permission now, and a position taken now */
export function again() {
  if (!rd() || !navigator.geolocation) return;
  set("hb", "start");
  navigator.geolocation.getCurrentPosition(
    (p) => { if (!rd()) return set("hb", "idle"); const ts = Number(p.timestamp); s.blocked = !1; void start({ lat: p.coords.latitude, lng: p.coords.longitude, acc: p.coords.accuracy, at: Number.isFinite(ts) && ts > 0 ? Math.min(ts, Date.now() + SKEW) : Date.now() }); },
    (e) => set("hb", e && e.code === 1 ? "denied" : "gps"), { enableHighAccuracy: !0, maximumAge: 0, timeout: 20000 });
}
let wired = !1;
function wire() {
  if (wired) return; wired = !0;
  document.addEventListener("visibilitychange", () => { if (!P.on) return; if (document.visibilityState === "visible") { if (!P.native) void start(); } else if (!P.native) stop(); });
  window.addEventListener("ow-presence-saved", () => { P.on && document.visibilityState === "visible" && void start(); });
  window.addEventListener("online", flush);
  try { sb.auth.onAuthStateChange((ev, se) => { const id = se && se.user && se.user.id; if (P.uid && id !== P.uid) { stop(!0); P.uid = null; set("on", !1); } }); } catch {}
  try { navigator.permissions && navigator.permissions.query({ name: "geolocation" }).then((p) => { p.onchange = () => p.state === "denied" && P.on && loss("os"); }, () => {}); } catch {}
}
/* what this driver said yes to lives on the server; this device only remembers that it may start */
export async function attach(uid) {
  if (!uid) return;
  wire();
  if (P.uid === uid) { if (P.on && P.hb === "idle" && document.visibilityState === "visible") void start(); return; }
  stop(!0); s.blocked = !1; set("uid", uid); set("lv", null); set("hb", "idle"); set("on", rd());
  if (P.on) await readLive();
  if (P.uid === uid && P.on && document.visibilityState === "visible") void start();
}
export async function readLive() {
  const uid = P.uid;
  try {
    const r = await sb.from("ride_driver_map_consent").select("accepted_at,live_notice_version,live_accepted_at,live_withdrawn_at").eq("driver_id", uid).maybeSingle();
    if (uid !== P.uid || !r || r.error) return;
    const c = r.data;
    set("lv", !!(c && c.live_notice_version === LIVE_NOTICE && c.live_accepted_at && !c.live_withdrawn_at && Date.parse(c.live_accepted_at) >= Date.parse(c.accepted_at)));
  } catch {}
}
/* one switch: on the map means the car on the map */
export async function turn(want) {
  const r = await sb.rpc("ride_driver_map_consent_set", { p_accept: want, p_notice_version: NOTICE, p_background: !1 }), o = first(r && r.data);
  if (r && r.error) throw r.error;
  if (!o || !o.ok) return (o && o.reason) || "error";
  try { want ? localStorage.setItem(ck(), String(NOTICE)) : localStorage.removeItem(ck()); } catch {}
  if (!want) { set("on", !1); stop(); return null; }
  s.blocked = !1;
  try { const q = await sb.rpc("ride_driver_map_live_set", { p_accept: !0, p_version: LIVE_NOTICE }), z = first(q && q.data); if (q && !q.error && z && z.ok) set("lv", !0); } catch {}
  set("on", !0);
  void start();
  return null;
}
/* after a reload, on any screen: only when this device already may use the location, so nothing ever asks out of the blue */
export async function boot() {
  try {
    const r = await sb.auth.getSession(), u = r && r.data && r.data.session && r.data.session.user;
    if (!u || localStorage.getItem("ow-pdm-c:" + u.id) !== String(NOTICE)) return;
    if (navigator.permissions && navigator.permissions.query) { const p = await navigator.permissions.query({ name: "geolocation" }); if (p.state !== "granted") return; }
    await attach(u.id);
  } catch {}
}
