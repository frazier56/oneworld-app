// rider3: shared rider pieces. Everything here is best-effort: a missing server function or a refused
// location means "no time, no filter, no clock" and the screen underneath is unchanged.
import { a as R, s as sb, W as tr } from "./index-DpAwH6VP.js";
import * as C from "./EtaCore-eta2.js";
const h = R.createElement;
const SCROLL = { whiteSpace: "nowrap", overflowX: "auto", WebkitOverflowScrolling: "touch", scrollbarWidth: "none" };
const first = (d) => (Array.isArray(d) ? d[0] : d) || null;

/** test drivers are stored as "Miguel Test Driver": riders see "Miguel" */
export const owShort = (n) => (typeof n === "string" ? n.replace(/\s+Test\b.*$/, "") : n);

/* ---------- Longest wait for a driver: saved preference + estimates ---------- */
export const owEtaTxt = (lang, min) => tr(lang, "About " + min + " min away", "A unos " + min + " min");
/** minutes from a map marker (coarse cell) to the pickup, same estimate the driver's phone uses */
export const owRowMin = (pos, row) => {
  if (!pos || !row) return null;
  const e = C.pickupEstimate({ lat: Number(row.cell_lat), lng: Number(row.cell_lng) }, { lat: Number(pos.lat), lng: Number(pos.lng) });
  return e ? e.min : null;
};
/** no limit, filter switched off, or no position = visible */
export const owWaitOk = (min, w) => !w || w.max == null || w.all || min == null || C.withinWait(min, w.max);
export function owUseWaitPref() {
  const [max, setMax] = R.useState(null);
  const [all, setAll] = R.useState(false);
  R.useEffect(() => {
    let on = true;
    // move2 (Lee): a wait limit counts only for the search it was set in. Nothing set since the app was opened = no limit, no chip, everyone shown.
    try { if (sessionStorage.getItem("ow_ride_wait_set") !== "1") return; } catch { return; }
    Promise.resolve(sb.rpc("ride_prefs_get")).then((r) => {
      if (!on || !r || r.error) return;
      const d = first(r.data), m = d && d.max_eta_min;
      if (m != null && Number.isFinite(Number(m)) && Number(m) > 0) setMax(Number(m));
    }).catch(() => {});
    return () => { on = false; };
  }, []);
  return { max, all, setAll };
}
/** Drivers list: the saved wait + minutes per driver from the rider's own position. eta is a Map or null. */
export function owUseWaitList() {
  const w = owUseWaitPref();
  const [eta, setEta] = R.useState(null), [far, setFar] = R.useState(null); /* world1: drivers in another country than this phone */
  R.useEffect(() => {
    let on = true;
    try {
      if (!navigator.geolocation) return;
      navigator.geolocation.getCurrentPosition((p) => {
        if (!on || !p || !p.coords) return;
        Promise.resolve(sb.rpc("ride_drivers_elsewhere", { p_lat: p.coords.latitude, p_lng: p.coords.longitude })).then((r) => { on && r && !r.error && Array.isArray(r.data) && r.data.length && setFar(new Set(r.data.map((x) => x.driver_id || x))); }).catch(() => {});
        Promise.resolve(sb.rpc("ride_driver_wait_list", { p_lat: p.coords.latitude, p_lng: p.coords.longitude })).then((r) => {
          if (!on || !r || r.error || !Array.isArray(r.data)) return;
          const m = new Map();
          for (const x of r.data) if (x && x.driver_id && Number.isFinite(Number(x.eta_min))) m.set(x.driver_id, Number(x.eta_min));
          setEta(m);
        }).catch(() => {});
      }, () => {}, { enableHighAccuracy: false, maximumAge: 120000, timeout: 10000 });
    } catch {}
    return () => { on = false; };
  }, []);
  const min = (id) => (eta && eta.has(id) ? eta.get(id) : null);
  const f = (list, keep) => (list && eta ? list.filter((q) => (keep && keep.has(q.driver_id)) || owWaitOk(min(q.driver_id), w)) : list);
  return { ...w, eta, min, f, far };
}
/** the switch: "Within 15 min" on = filter, off = show all. Hidden when the rider set no limit. */
export function OwWaitChip({ lang, w, dark, style }) {
  if (!w || w.max == null) return null;
  const on = !w.all;
  const st = dark
    ? { display: "inline-flex", alignItems: "center", minHeight: 44, padding: "0 14px", fontSize: 13, fontWeight: 800, borderRadius: 999, cursor: "pointer", background: on ? "#14b8a6" : "#000", color: on ? "#04201d" : "#fff", border: "1px solid rgba(255,255,255,.28)", boxShadow: "0 1px 4px rgba(0,0,0,.35)", ...SCROLL, ...(style || {}) }
    : { ...SCROLL, ...(style || {}) };
  return h("button", { type: "button", role: "switch", "aria-checked": on, "data-ow": "wait-filter", onClick: () => w.setAll(on),
    className: dark ? "ow-tap" : "ow-tap rounded-full border px-3 py-2 text-[13px] font-bold " + (on ? "border-teal bg-teal/10" : "ow-edge"), style: st },
    tr(lang, "Within " + w.max + " min", "Hasta " + w.max + " min"));
}
export function OwWaitEmpty({ lang, w }) {
  if (!w || w.max == null || w.all) return null;
  return h("div", { "data-ow": "wait-empty", className: "card p-6 text-center" },
    h("p", { className: "text-sm font-bold" }, tr(lang, "No drivers within " + w.max + " min right now.", "No hay conductores a " + w.max + " min o menos ahora.")),
    h("button", { type: "button", onClick: () => w.setAll(true), className: "btn-primary mt-3" }, tr(lang, "Show all", "Ver todos")));
}

/* ---------- Answer window (legs3): lights up only when the server sends due_at / expired_at ---------- */
let awMissing = false;
export function owUseAnsWin(rid, active) {
  const [st, setSt] = R.useState(null);
  R.useEffect(() => {
    if (!rid || !active || awMissing) { setSt(null); return; }
    let on = true, tm = null;
    const go = () => {
      Promise.resolve(sb.rpc("ride_answer_windows", { p_request: rid })).then((r) => {
        if (!on) return;
        if (r && r.error) {
          const c = String(r.error.code || "");
          if (c === "PGRST202" || c === "42883" || /Could not find the function/i.test(String(r.error.message || ""))) { awMissing = true; setSt(null); return; }
          tm = setTimeout(go, 15000); return;
        }
        const d = r && r.data;
        if (!d || !Array.isArray(d.drivers)) { setSt(null); return; }
        const sn = Date.parse(d.server_now), off = Number.isFinite(sn) ? sn - Date.now() : 0, by = {};
        let any = false;
        for (const x of d.drivers) { if (!x) continue; by[x.driver_id] = x; if (x.due_at || x.expired_at) any = true; }
        setSt(any ? { by, off, closed: !!d.system_closed, list: d.drivers } : null);
        if (d.status === "open") tm = setTimeout(go, 10000);
      }).catch(() => { if (on) tm = setTimeout(go, 15000); });
    };
    go();
    return () => { on = false; clearTimeout(tm); };
  }, [rid, active]);
  return st;
}
const mmss = (s) => { s = Math.max(0, Math.floor(s)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
/** rider, one driver row: countdown while waiting; "Jennifer didn't answer" + Pick another driver after */
export function OwAnsLine({ lang, aw, driverId, name }) {
  const w = aw && aw.by ? aw.by[driverId] : null;
  const live = !!(w && !w.expired_at && w.due_at && !w.answered && w.state === "sent");
  const [, tick] = R.useState(0);
  R.useEffect(() => {
    if (!live) return;
    const t = setInterval(() => tick((n) => n + 1), 1000);
    return () => clearInterval(t);
  }, [live]);
  if (!w) return null;
  if (w.expired_at) return h("div", { "data-ow": "answer-expired", role: "status", className: "mt-2" },
    h("p", { className: "text-[14px] font-bold", style: SCROLL }, tr(lang, (name || "Your driver") + " didn't answer", (name || "Esa persona") + " no respondió")),
    h("a", { href: "/rides/drivers", "data-ow": "answer-pick-another", className: "ow-tap ow-edge mt-2 flex w-full items-center justify-center rounded-xl border text-[14px] font-bold", style: { minHeight: 48 } }, tr(lang, "Pick another driver", "Elegir de nuevo")),
    h("p", { className: "mt-1.5 text-[12.5px] opacity-70" }, tr(lang, "Your trip details are kept.", "Los datos de su viaje se conservan.")));
  if (!live) return null;
  const left = (Date.parse(w.due_at) - (Date.now() + (aw.off || 0))) / 1000;
  return h("p", { "data-ow": "answer-count", role: "timer", "aria-live": "off", className: "mt-2 text-[14px] font-bold", style: { ...SCROLL, color: left <= 30 ? "#e11d48" : undefined } },
    left > 0 ? tr(lang, "Time left to answer: ", "Tiempo para responder: ") + mmss(left) : tr(lang, "Time is up. Checking…", "Se acabó el tiempo. Verificando…"));
}
/** driver: my own answer-by time (ISO) or null */
export const owAnsMine = (aw) => { const m = aw && aw.list && aw.list[0]; return m && !m.expired_at && m.due_at ? m.due_at : null; };

/* ---------- Ride for someone else: the passenger's name and phone must never be lost silently ---------- */
const RK = (id) => "ow:rpfail:" + id;
const rd = (id) => { try { return JSON.parse(sessionStorage.getItem(RK(id)) || "null"); } catch { return null; } };
export function owRpMark(id, pp, s) { try { sessionStorage.setItem(RK(id), JSON.stringify({ n: pp.n, p: pp.p, s, t: Date.now() })); } catch {} }
export function owRpClear(id) { try { sessionStorage.removeItem(RK(id)); } catch {} }
const failed = (m) => !!m && (m.s === "fail" || Date.now() - (m.t || 0) > 30000);
export function OwRpFail({ rid, lang }) {
  const [m, setM] = R.useState(() => rd(rid));
  const [busy, setBusy] = R.useState(false);
  const [ok, setOk] = R.useState(false);
  R.useEffect(() => {
    setM(rd(rid));
    const t = setInterval(() => setM(rd(rid)), 2000);
    return () => clearInterval(t);
  }, [rid]);
  if (ok) return h("p", { role: "status", "data-ow": "rp-saved", className: "card mt-3 !p-4 text-[14px] font-bold" }, tr(lang, "Passenger saved.", "Datos guardados."));
  if (!failed(m)) return null;
  const again = () => {
    if (busy) return;
    setBusy(true);
    Promise.race([Promise.resolve(sb.rpc("ride_request_set_passenger", { p_request: rid, p_name: m.n, p_phone: m.p })), new Promise((z) => setTimeout(() => z({ error: { code: "timeout" } }), 10000))])
      .then((x) => { if (x && x.error) owRpMark(rid, m, "fail"); else { owRpClear(rid); setOk(true); } })
      .catch(() => owRpMark(rid, m, "fail"))
      .finally(() => setBusy(false));
  };
  return h("div", { role: "alert", "data-ow": "rp-fail", className: "card mt-3 !p-4", style: { border: "1px solid rgba(225,29,72,.55)" } },
    h("p", { className: "text-[14px] font-bold leading-snug" }, tr(lang, "The passenger's name and phone were not saved. The driver doesn't have them yet.", "No se guardaron el nombre y el teléfono de quien viaja. Quien conduce aún no los tiene.")),
    h("button", { type: "button", disabled: busy, "aria-busy": busy ? "true" : undefined, onClick: again, className: "btn-primary mt-3 w-full disabled:opacity-50", style: { minHeight: 48 } }, tr(lang, "Try again", "Intentar de nuevo")));
}
