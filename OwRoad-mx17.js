/* fix1 (Lee, 24 Dec 2026 12:19): cars stand on the road and face the way it runs, never on a house.
   One request to Mapbox places up to 25 cars at once; the answers are kept while the app is open. */
const KEY = "pk.eyJ1IjoiZnJhemllcmxlZSIsImEiOiJjbXh5dzI4anowM3BmMzB0NjgzbmwzaDZvIn0.8hBcpylnloQUu6XIltStMA";
const mem = new Map(), wait = new Map(), subs = new Set();
/* mx17 (Lee, 25 Dec 12:17): cars waited for this answer on every visit. Roads do not move, so the answers for area
   squares (never a car's exact place) are kept on the phone: at most 300, refreshed whenever one is added. */
const LS = "ow-road-v1", pk = new Set(); let saveT = 0;
try { const j = JSON.parse(localStorage.getItem(LS) || "null"); if (j && j.at && Date.now() - j.at < 12096e5 && j.m && typeof j.m === "object") for (const k in j.m) { const v = j.m[k]; if (v && Number.isFinite(v.la) && Number.isFinite(v.ln)) { mem.set(k, v); pk.add(k); } } } catch {}
const owSave = () => { saveT || (saveT = setTimeout(() => { saveT = 0; try { const o = {}; let n = 0; for (const k of [...pk].reverse()) { const v = mem.get(k); if (v && n < 300) { o[k] = v; n++; } else pk.delete(k); } localStorage.setItem(LS, JSON.stringify({ at: Date.now(), m: o })); } catch {} }, 800)); };
let tm = 0, fails = 0;
const id = (a, b) => a.toFixed(4) + "," + b.toFixed(4);
const mtr = (a, b) => Math.hypot((b.la - a.la) * 110540, (b.ln - a.ln) * 111320 * Math.cos((a.la * Math.PI) / 180));
const tell = () => subs.forEach((f) => { try { f(); } catch {} });
export const owRoadOn = (f) => { subs.add(f); return () => subs.delete(f); };
/* loose = the place is only approximate, so a real street is preferred over a driveway or a parking lot.
   the road next to this place: {la, ln, hd, d (metres away)}; undefined = not known yet, null = no road */
export function owRoad(la, ln, loose) {
  if (!Number.isFinite(la) || !Number.isFinite(ln)) return null;
  const k = id(la, ln);
  if (mem.has(k)) return mem.get(k);
  if (fails > 4) return null;
  if (!wait.has(k)) { wait.set(k, { k, la: Number(la.toFixed(4)), ln: Number(ln.toFixed(4)), loose, n: 0 }); tm || (tm = setTimeout(flush, 60)); }
  return undefined;
}
function flush() {
  tm = 0;
  const left = [...wait.values()].filter((p) => !p.go);
  while (left.length) {
    const a = left.shift(), g = [a];
    for (let i = 0; i < left.length && g.length < 24; ) mtr(a, left[i]) < 40000 ? g.push(left.splice(i, 1)[0]) : i++;
    g.forEach((p) => { p.go = 1; });
    ask(g);
  }
}
function done(g, f) { let nw = 0; g.forEach((p, i) => { wait.delete(p.k); const v = f(p, i); mem.set(p.k, v); if (p.loose && v) { pk.delete(p.k); pk.add(p.k); nw++; } }); while (mem.size > 600) mem.delete(mem.keys().next().value); nw && owSave(); tell(); }
async function ask(g, again) {
  /* one car alone needs a second place to drive to */
  const q = g.length > 1 ? g : [g[0], { la: g[0].la + 0.006, ln: g[0].ln }], ac = new AbortController(), t = setTimeout(() => ac.abort(), 9e3);
  try {
    const r = await fetch("https://api.mapbox.com/directions/v5/mapbox/driving/" + q.map((p) => p.ln + "," + p.la).join(";") + "?overview=false&steps=true&geometries=polyline&access_token=" + KEY, { signal: ac.signal });
    const d = await r.json(), w = d && d.waypoints, L = d && d.routes && d.routes[0] && d.routes[0].legs;
    if (!L || !w || w.length !== q.length) {
      if (r.status < 500 && r.status !== 429 && g.length > 1 && (d.code === "NoRoute" || d.code === "NoSegment")) { const h = g.length >> 1; ask(g.slice(0, h)); ask(g.slice(h)); return; }
      if (d && (d.code === "NoRoute" || d.code === "NoSegment")) return done(g, () => null);
      throw new Error("road");
    }
    fails = 0;
    const no = g.filter((p, i) => p.loose && !w[i].name && p.n < 3).map((p) => { const a = p.n * 2.1 + 0.8, m = 0.0014 + 0.0007 * p.n; return { ...p, n: p.n + 1, la: Number((p.la + m * Math.sin(a)).toFixed(5)), ln: Number((p.ln + m * Math.cos(a)).toFixed(5)) }; });
    if (no.length) ask(no);
    const ks = new Set(no.map((p) => p.k)), ix = new Map(g.map((p, i) => [p, i]));
    done(g.filter((p) => !ks.has(p.k)), (p) => {
      const i = ix.get(p);
      const s = (l, n) => l && l.distance > 3 && l.steps && l.steps.length ? l.steps[n < 0 ? l.steps.length - 1 : 0].maneuver : null, a = s(L[i], 0), b = s(L[i - 1], -1), o = { la: w[i].location[1], ln: w[i].location[0], hd: a ? a.bearing_after : b ? b.bearing_before : null };
      o.d = mtr(p, o);
      return o;
    });
  } catch {
    fails++;
    if (!again) return void setTimeout(() => ask(g, 1), 2500);
    done(g, () => null); g.forEach((p) => mem.delete(p.k));
  } finally { clearTimeout(t); }
}
/* a car standing still keeps the side of the road it was facing */
export const owSide = (road, hd) => (road == null ? hd : hd == null ? road : Math.abs(((road - hd + 540) % 360) - 180) > 90 ? (road + 180) % 360 : road);
