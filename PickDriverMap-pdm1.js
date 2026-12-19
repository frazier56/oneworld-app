import { a as R, j as t, b as useLang, u as useAuth, W as tr, s as sb, L as Link, y as lnk, X as useNav } from "./index-DpAwH6VP.js";
import { pdmUi } from "./pdmFlag-pdm1.js";
export { pdmUi };

const NOTICE = 1;
const ZOOMS = [500, 1000, 2000, 4000, 8000, "country"];
const W = 360;
const C = 180;
const RP = 150;

const code = (e) => String((e && e.code) || "");
const kind = (e) => {
  const c = code(e);
  if (c === "OW503") return "disabled";
  if (c === "OW422") return "market";
  if (c === "OW429") return "rate";
  if (c === "42501") return "signin";
  return "other";
};
const first = (d) => (Array.isArray(d) ? d[0] : d) || null;
const mk = (n) => (n ? String(n).trim() : "");
const dist = (a, b) => {
  const m = Math.cos((a.lat * Math.PI) / 180);
  return { x: (b.lng - a.lng) * m * 111320, y: (b.lat - a.lat) * 110540 };
};
const fmtOnApp = (l, y, m) => {
  y = Number(y) || 0;
  m = Number(m) || 0;
  if (!y && !m) return tr(l, "New on the app", "Nuevo en la app");
  const a = y ? (l === "es" ? y + (y === 1 ? " año" : " años") : y + (y === 1 ? " yr" : " yrs")) : "";
  const b = m ? (l === "es" ? m + (m === 1 ? " mes" : " meses") : m + " mo") : "";
  return [a, b].filter(Boolean).join(" ");
};
const fmtRate = (l, avg, n) =>
  Number(n) > 0 ? "\u2605 " + Number(avg).toFixed(1) + " (" + n + ")" : tr(l, "No ratings yet", "Sin calificaciones");
const fmtCar = (c) => [c.year, c.make, c.model].filter(Boolean).join(" ") + (c.colour ? " \u00b7 " + c.colour : "");
const osc = (l, d) => { const v = d && (d.one_score != null ? d.one_score : d.onescore); return v == null || v === "" ? "" : "OneScore " + Math.round(Number(v)); };
const pubUrl = (p) => {
  if (!p) return "";
  try {
    return sb.storage.from("ride-vehicle-public").getPublicUrl(p).data.publicUrl || "";
  } catch {
    return "";
  }
};
const box = { border: "1px solid rgba(128,128,128,.35)", borderRadius: 16 };
const btnLine = "ow-tap ow-edge rounded-full border px-3 py-3 text-[14px] font-bold";

function Photo({ url, name, size }) {
  const [bad, setBad] = R.useState(false);
  const ini = (name || "?").split(/\s+/).map((x) => x[0]).slice(0, 2).join("").toUpperCase();
  const st = { width: size, height: size, borderRadius: "50%", flex: "none", objectFit: "cover" };
  if (url && !bad) return t.jsx("img", { src: url, alt: "", style: st, onError: () => setBad(!0), "data-ow": "pdm-photo" });
  return t.jsx("div", { "aria-hidden": !0, style: { ...st, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, background: "rgba(20,184,166,.18)" }, children: ini });
}

function Car({ x, y, sel, label, onPick }) {
  return t.jsxs("g", {
    transform: "translate(" + x + " " + y + ")",
    role: "button",
    tabIndex: 0,
    "aria-label": label,
    "data-ow": "pdm-car",
    style: { cursor: "pointer", outline: "none" },
    onClick: onPick,
    onKeyDown: (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        onPick();
      }
    },
    children: [
      t.jsx("circle", { r: 20, fill: "transparent" }),
      sel && t.jsx("circle", { r: 17, fill: "rgba(20,184,166,.22)", stroke: "#14b8a6", strokeWidth: 2 }),
      t.jsx("rect", { x: -10, y: -3, width: 20, height: 8, rx: 3, fill: "#14b8a6" }),
      t.jsx("path", { d: "M-6 -3 L-4 -8 H4 L6 -3 Z", fill: "#14b8a6" }),
      t.jsx("circle", { cx: -5, cy: 5, r: 2.2, fill: "#0b3b36" }),
      t.jsx("circle", { cx: 5, cy: 5, r: 2.2, fill: "#0b3b36" }),
    ],
  });
}

export function PdmReserve({ lang, row, pos, onClose, onGone, onDone }) {
  const [drop, setDrop] = R.useState("");
  const [note, setNote] = R.useState("");
  const [busy, setBusy] = R.useState(!1);
  const [msg, setMsg] = R.useState(null);
  const lock = R.useRef(!1);
  const key = "ow-pdm-op:" + row.ref;
  const cur = lang === "es" ? "COP" : "USD";
  async function go() {
    if (lock.current) return;
    const d = drop.trim();
    if (d.length < 3) return setMsg(tr(lang, "Add the drop-off.", "Agregue el destino."));
    lock.current = !0;
    setBusy(!0);
    setMsg(null);
    let st = null;
    try {
      st = JSON.parse(sessionStorage.getItem(key) || "null");
    } catch {}
    if (!st || st.d !== d || st.n !== note.trim()) {
      st = { op: crypto.randomUUID(), at: new Date(Date.now() + 10 * 6e4).toISOString(), d, n: note.trim() };
      try {
        sessionStorage.setItem(key, JSON.stringify(st));
      } catch {}
    }
    try {
      const r = await sb.rpc("ride_request_create_preferred", {
        p_op: st.op,
        p_ref: row.ref,
        p_pickup: { label: tr(lang, "My location", "Mi ubicación"), lat: pos.lat, lng: pos.lng },
        p_stops: [],
        p_dropoff: { label: d },
        p_pickup_at: st.at,
        p_note: st.n,
        p_price_mode: "wait",
        p_offer: null,
        p_currency: cur,
        p_text: null,
      });
      if (r && r.error) {
        const k = kind(r.error);
        setMsg(
          k === "rate"
            ? tr(lang, "Too many requests. Try again later.", "Demasiadas solicitudes. Intente más tarde.")
            : tr(lang, "That did not send. Your trip is kept. Try again.", "No se envió. Su viaje se conserva. Intente de nuevo."),
        );
        return;
      }
      const o = first(r && r.data);
      if (o && o.ok && o.request_id) {
        try {
          sessionStorage.removeItem(key);
        } catch {}
        onDone(o.request_id);
        return;
      }
      const why = o && o.reason;
      if (why === "driver_unavailable") {
        try {
          sessionStorage.removeItem(key);
        } catch {}
        onGone("gone");
      } else if (why === "pickup_changed") {
        try {
          sessionStorage.removeItem(key);
        } catch {}
        onGone("moved");
      } else if (why === "disabled") setMsg(tr(lang, "Reserving from the map is not available yet.", "Reservar desde el mapa aún no está disponible."));
      else if (why === "op_conflict") {
        try {
          sessionStorage.removeItem(key);
        } catch {}
        setMsg(tr(lang, "Something changed. Tap Reserve again.", "Algo cambió. Toque Reservar de nuevo."));
      } else if (why === "bad_input") setMsg(tr(lang, "Check the drop-off.", "Revise el destino."));
      else setMsg(tr(lang, "That did not send. Your trip is kept. Try again.", "No se envió. Su viaje se conserva. Intente de nuevo."));
    } catch {
      setMsg(tr(lang, "That did not send. Your trip is kept. Try again.", "No se envió. Su viaje se conserva. Intente de nuevo."));
    } finally {
      lock.current = !1;
      setBusy(!1);
    }
  }
  const inp = { width: "100%", padding: "12px 14px", borderRadius: 12, border: "1px solid rgba(128,128,128,.45)", background: "transparent", color: "inherit", fontSize: 16 };
  return t.jsxs("div", {
    "data-ow": "pdm-reserve",
    className: "card",
    style: { position: "fixed", left: 0, right: 0, bottom: 0, zIndex: 120, maxHeight: "85vh", overflowY: "auto", padding: 16, paddingBottom: "calc(16px + env(safe-area-inset-bottom))", borderRadius: "20px 20px 0 0" },
    children: [
      t.jsx("h2", { style: { fontSize: 17, fontWeight: 800 }, children: tr(lang, "Reserve this driver", "Reservar este conductor") }),
      t.jsx("p", { style: { fontSize: 13, opacity: 0.7, marginTop: 4 }, children: tr(lang, "Pickup is where you are now. The driver will propose the price.", "La recogida es donde está ahora. El conductor propondrá el precio.") }),
      t.jsx("label", { style: { display: "block", marginTop: 12, fontSize: 13, fontWeight: 700 }, htmlFor: "pdm-drop", children: tr(lang, "Where to?", "¿A dónde?") }),
      t.jsx("input", { id: "pdm-drop", style: inp, value: drop, maxLength: 200, autoComplete: "off", onChange: (e) => setDrop(e.target.value), "data-ow": "pdm-drop" }),
      t.jsx("label", { style: { display: "block", marginTop: 10, fontSize: 13, fontWeight: 700 }, htmlFor: "pdm-note", children: tr(lang, "Note (optional)", "Nota (opcional)") }),
      t.jsx("input", { id: "pdm-note", style: inp, value: note, maxLength: 200, autoComplete: "off", onChange: (e) => setNote(e.target.value), "data-ow": "pdm-note" }),
      msg && t.jsx("p", { role: "alert", "data-ow": "pdm-reserve-msg", style: { marginTop: 10, fontSize: 13.5, fontWeight: 700, color: "#dc2626" }, children: msg }),
      t.jsxs("div", { style: { display: "flex", gap: 8, marginTop: 14 }, children: [
        t.jsx("button", { type: "button", className: btnLine, style: { flex: 1 }, onClick: onClose, disabled: busy, "data-ow": "pdm-reserve-back", children: tr(lang, "Back", "Atrás") }),
        t.jsx("button", { type: "button", className: "btn-primary", style: { flex: 2 }, onClick: go, disabled: busy, "data-ow": "pdm-reserve-go", children: busy ? tr(lang, "Sending…", "Enviando…") : tr(lang, "Reserve", "Reservar") }),
      ] }),
    ],
  });
}

function Passport({ lang, row, onBack }) {
  const [st, setSt] = R.useState({ s: "load" });
  R.useEffect(() => {
    let live = !0;
    Promise.resolve(sb.rpc("ride_driver_map_profile", { p_ref: row.ref })).then(
      (r) => {
        if (!live) return;
        const d = first(r && r.data);
        if (r && r.error) setSt({ s: "err" });
        else if (!d || !d.full_name) setSt({ s: "gone" });
        else setSt({ s: "ok", d });
      },
      () => live && setSt({ s: "err" }),
    );
    return () => {
      live = !1;
    };
  }, [row.ref]);
  const d = st.d;
  return t.jsxs("div", {
    "data-ow": "pdm-passport",
    className: "card",
    style: { position: "fixed", inset: 0, zIndex: 130, overflowY: "auto", padding: 16, paddingBottom: "calc(24px + env(safe-area-inset-bottom))", borderRadius: 0 },
    children: [
      t.jsx("button", { type: "button", className: btnLine, onClick: onBack, "data-ow": "pdm-passport-back", children: "\u2190 " + tr(lang, "Back to map", "Volver al mapa") }),
      st.s === "load" && t.jsx("p", { role: "status", style: { marginTop: 16, opacity: 0.7 }, children: tr(lang, "Loading…", "Cargando…") }),
      st.s === "err" && t.jsx("p", { role: "alert", style: { marginTop: 16 }, children: tr(lang, "Could not load this passport. Go back and try again.", "No se pudo cargar. Vuelva e intente de nuevo.") }),
      st.s === "gone" && t.jsx("p", { role: "status", style: { marginTop: 16 }, children: tr(lang, "This driver is no longer available.", "Este conductor ya no está disponible.") }),
      st.s === "ok" && t.jsxs("div", { style: { marginTop: 16 }, children: [
        t.jsxs("div", { style: { display: "flex", gap: 14, alignItems: "center" }, children: [
          t.jsx(Photo, { url: d.photo_url, name: d.full_name, size: 76 }),
          t.jsxs("div", { children: [
            t.jsx("h1", { style: { fontSize: 20, fontWeight: 800 }, children: d.full_name }),
            t.jsx("p", { style: { fontSize: 14, marginTop: 2 }, children: fmtRate(lang, d.rating_avg, d.rating_count) }),
            osc(lang, d) && t.jsx("p", { style: { fontSize: 14, fontWeight: 800 }, children: osc(lang, d) }),
          ] }),
        ] }),
        t.jsxs("dl", { style: { marginTop: 16, display: "grid", gridTemplateColumns: "1fr auto", rowGap: 10, fontSize: 14 }, children: [
          t.jsx("dt", { style: { opacity: 0.7 }, children: tr(lang, "On the app", "En la app") }),
          t.jsx("dd", { style: { fontWeight: 700 }, children: fmtOnApp(lang, d.on_app_years, d.on_app_months) }),
          d.driving_since && t.jsx("dt", { style: { opacity: 0.7 }, children: tr(lang, "Driving since", "Conduce desde") }),
          d.driving_since && t.jsx("dd", { style: { fontWeight: 700 }, children: String(d.driving_since).slice(0, 7) }),
          t.jsx("dt", { style: { opacity: 0.7 }, children: tr(lang, "Rides completed", "Viajes completados") }),
          t.jsx("dd", { style: { fontWeight: 700 }, children: Number(d.rides_completed) || 0 }),
          t.jsx("dt", { style: { opacity: 0.7 }, children: tr(lang, "Car", "Carro") }),
          t.jsx("dd", { style: { fontWeight: 700, textAlign: "right" }, children: fmtCar(d) }),
          t.jsx("dt", { style: { opacity: 0.7 }, children: tr(lang, "Car checked", "Carro verificado") }),
          t.jsx("dd", { style: { fontWeight: 700 }, children: d.vehicle_verified ? tr(lang, "Yes", "Sí") : tr(lang, "Not yet", "Aún no") }),
        ] }),
        pubUrl(d.public_photo_path) && t.jsx("img", { src: pubUrl(d.public_photo_path), alt: tr(lang, "The car, outside", "El carro, por fuera"), style: { marginTop: 16, width: "100%", maxHeight: 220, objectFit: "cover", borderRadius: 14 }, onError: (e) => (e.currentTarget.style.display = "none") }),
      ] }),
    ],
  });
}

function MiniCard({ lang, row, onClose, onExpand, onReserve, onGone }) {
  const [st, setSt] = R.useState({ s: "load" });
  R.useEffect(() => {
    let live = !0;
    setSt({ s: "load" });
    Promise.resolve(sb.rpc("ride_driver_map_card", { p_ref: row.ref })).then(
      (r) => {
        if (!live) return;
        const d = first(r && r.data);
        if (r && r.error) setSt({ s: "err" });
        else if (!d || !d.full_name) setSt({ s: "gone" });
        else setSt({ s: "ok", d });
      },
      () => live && setSt({ s: "err" }),
    );
    return () => {
      live = !1;
    };
  }, [row.ref]);
  const d = st.d;
  return t.jsxs("div", {
    "data-ow": "pdm-card",
    className: "card",
    role: "dialog",
    "aria-label": tr(lang, "Driver", "Conductor"),
    style: { position: "fixed", left: 8, right: 8, bottom: "calc(72px + env(safe-area-inset-bottom))", zIndex: 110, maxHeight: "55vh", overflowY: "auto", padding: 14, borderRadius: 20 },
    children: [
      t.jsx("button", { type: "button", "aria-label": tr(lang, "Close", "Cerrar"), onClick: onClose, "data-ow": "pdm-card-close", style: { position: "absolute", top: 6, right: 8, width: 44, height: 44, fontSize: 22, lineHeight: 1 }, children: "\u00d7" }),
      st.s === "load" && t.jsx("p", { role: "status", style: { padding: "8px 4px", opacity: 0.7 }, children: tr(lang, "Loading…", "Cargando…") }),
      st.s === "err" && t.jsxs("div", { role: "alert", children: [
        t.jsx("p", { style: { padding: "8px 4px" }, children: tr(lang, "Could not load this driver.", "No se pudo cargar este conductor.") }),
        t.jsx("button", { type: "button", className: btnLine, onClick: () => setSt({ s: "load", k: Date.now() }) || onClose(), children: tr(lang, "Back to map", "Volver al mapa") }),
      ] }),
      st.s === "gone" && t.jsxs("div", { role: "status", "data-ow": "pdm-gone", children: [
        t.jsx("p", { style: { padding: "8px 4px", fontWeight: 700 }, children: tr(lang, "This driver is no longer available.", "Este conductor ya no está disponible.") }),
        t.jsx("button", { type: "button", className: btnLine, onClick: () => { onGone(); onClose(); }, children: tr(lang, "Back to map", "Volver al mapa") }),
      ] }),
      st.s === "ok" && t.jsxs("div", { children: [
        t.jsxs("div", { style: { display: "flex", gap: 12, alignItems: "center", paddingRight: 40 }, children: [
          t.jsx(Photo, { url: d.photo_url, name: d.full_name, size: 56 }),
          t.jsxs("div", { style: { minWidth: 0 }, children: [
            t.jsx("div", { "data-ow": "pdm-name", style: { fontSize: 17, fontWeight: 800 }, children: d.full_name }),
            t.jsx("div", { style: { fontSize: 13.5 }, children: fmtRate(lang, d.rating_avg, d.rating_count) }),
            osc(lang, d) && t.jsx("div", { "data-ow": "pdm-onescore", style: { fontSize: 13.5, fontWeight: 800 }, children: osc(lang, d) }),
            t.jsx("div", { style: { fontSize: 13, opacity: 0.7 }, children: tr(lang, "On the app: ", "En la app: ") + fmtOnApp(lang, d.on_app_years, d.on_app_months) }),
          ] }),
        ] }),
        t.jsx("p", { style: { marginTop: 10, fontSize: 14, fontWeight: 600 }, children: fmtCar(d) }),
        pubUrl(d.public_photo_path) && t.jsx("img", { src: pubUrl(d.public_photo_path), alt: tr(lang, "The car, outside", "El carro, por fuera"), style: { marginTop: 8, width: "100%", height: 120, objectFit: "cover", borderRadius: 12 }, onError: (e) => (e.currentTarget.style.display = "none") }),
        t.jsxs("div", { style: { display: "flex", gap: 8, marginTop: 12, alignItems: "center" }, children: [
          t.jsx("button", { type: "button", onClick: onExpand, "data-ow": "pdm-expand", style: { minHeight: 44, padding: "0 6px", textDecoration: "underline", textUnderlineOffset: 4, fontWeight: 700, fontSize: 14 }, children: tr(lang, "Expand", "Ampliar") }),
          t.jsx("button", { type: "button", className: "btn-primary", style: { flex: 1 }, onClick: onReserve, "data-ow": "pdm-reserve-open", children: tr(lang, "Reserve", "Reservar") }),
        ] }),
      ] }),
    ],
  });
}

const LEVELS = [500, 1000, 2000, 4000, 8000];
const lvl = (v) => LEVELS.find((x) => x >= v) || "country";

export function PdmMapOverlay({ lang, onClose }) {
  const nav = useNav();
  const [gs, setGs] = R.useState("wait");
  const [pos, setPos] = R.useState(null);
  const [vr, setVr] = R.useState(2000);
  const [rows, setRows] = R.useState([]);
  const [fs, setFs] = R.useState("load");
  const [sel, setSel] = R.useState(null);
  const [view, setView] = R.useState("map");
  const [note, setNote] = R.useState(null);
  const [dim, setDim] = R.useState({ w: 360, h: 640 });
  const seq = R.useRef(0);
  const box = R.useRef(null);
  const ptr = R.useRef(new Map());
  const pin = R.useRef(null);
  const vrRef = R.useRef(2000);
  vrRef.current = vr;
  const lv = lvl(vr);

  const locate = R.useCallback(() => {
    if (!navigator.geolocation) return setGs("none");
    setGs("wait");
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setPos({ lat: p.coords.latitude, lng: p.coords.longitude });
        setGs("ok");
      },
      () => setGs("denied"),
      { enableHighAccuracy: !0, timeout: 15000, maximumAge: 20000 },
    );
  }, []);
  R.useEffect(() => {
    locate();
  }, [locate]);
  R.useEffect(() => {
    const el = box.current;
    if (!el) return;
    const f = () => setDim({ w: el.clientWidth || 360, h: el.clientHeight || 640 });
    f();
    let ro;
    try {
      ro = new ResizeObserver(f);
      ro.observe(el);
    } catch {}
    window.addEventListener("resize", f);
    return () => {
      window.removeEventListener("resize", f);
      ro && ro.disconnect();
    };
  }, [gs]);
  R.useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  const load = R.useCallback(async () => {
    if (!pos) return;
    const my = ++seq.current;
    try {
      const r = await sb.rpc("ride_driver_map_nearby", { p_lat: pos.lat, p_lng: pos.lng, p_radius_m: lv === "country" ? 8000 : lv, p_scope: lv === "country" ? "country" : "local" });
      if (my !== seq.current) return;
      if (r && r.error) {
        const k = kind(r.error);
        setFs(k === "other" ? "err" : k);
        return;
      }
      setRows(Array.isArray(r && r.data) ? r.data : []);
      setFs("ok");
    } catch {
      my === seq.current && setFs("err");
    }
  }, [pos, lv]);
  R.useEffect(() => {
    if (!pos) return;
    setFs((x) => (x === "ok" ? x : "load"));
    const first = setTimeout(load, 350);
    const id = setInterval(() => document.visibilityState === "visible" && load(), 30000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, [pos, lv, load]);

  const clampV = (v) => Math.min(250000, Math.max(300, v));
  const down = (e) => {
    ptr.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptr.current.size === 2) {
      const [a, b] = [...ptr.current.values()];
      pin.current = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, v: vrRef.current };
    }
  };
  const move = (e) => {
    if (!ptr.current.has(e.pointerId)) return;
    ptr.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptr.current.size === 2 && pin.current) {
      const [a, b] = [...ptr.current.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y) || 1;
      setVr(clampV(pin.current.v * (pin.current.d / d)));
    }
  };
  const up = (e) => {
    ptr.current.delete(e.pointerId);
    if (ptr.current.size < 2) pin.current = null;
  };
  const wheel = (e) => setVr((v) => clampV(v * Math.exp(e.deltaY * 0.002)));

  const cx = dim.w / 2;
  const cy = dim.h / 2;
  const RP = Math.max(60, Math.min(dim.w, dim.h) / 2 - 18);
  const k = RP / vr;
  const pts = pos ? rows.map((r) => ({ r, ...dist(pos, { lat: Number(r.cell_lat), lng: Number(r.cell_lng) }) })) : [];
  const cnt = {};
  const shown = [];
  let hidden = 0;
  pts.forEach((p) => {
    const px = cx + p.x * k;
    const py = cy - p.y * k;
    if (px < 8 || px > dim.w - 8 || py < 56 || py > dim.h - 70) return void hidden++;
    const kk = Math.round(p.x / 100) + ":" + Math.round(p.y / 100);
    const i = (cnt[kk] = (cnt[kk] || 0) + 1) - 1;
    const a = i * 2.4;
    const o = Math.min(i * 7, 16);
    shown.push({ r: p.r, x: px + Math.cos(a) * o, y: py + Math.sin(a) * o });
  });
  const ringLabel = (m) => (m >= 1000 ? (m / 1000).toFixed(m % 1000 ? 1 : 0) + " km" : Math.round(m) + " m");
  const selRow = sel && rows.find((r) => r.ref === sel.ref) ? rows.find((r) => r.ref === sel.ref) : sel;
  const msg =
    fs === "disabled" ? tr(lang, "The driver map is not available yet.", "El mapa de conductores aún no está disponible.")
    : fs === "market" ? tr(lang, "The driver map is not open in your area yet.", "El mapa de conductores aún no está abierto en su zona.")
    : fs === "rate" ? tr(lang, "Too many looks. Wait a minute and try again.", "Demasiadas consultas. Espere un minuto e intente de nuevo.")
    : fs === "signin" ? tr(lang, "Sign in to see drivers.", "Inicie sesión para ver conductores.")
    : fs === "err" ? tr(lang, "Could not load drivers. Try again.", "No se pudieron cargar los conductores. Intente de nuevo.")
    : null;
  const bar = { position: "absolute", left: 10, right: 10, display: "flex", alignItems: "center", gap: 8, zIndex: 2 };
  return t.jsxs("div", {
    "data-ow": "pdm-map",
    className: "card",
    role: "dialog",
    "aria-label": tr(lang, "Driver map", "Mapa de conductores"),
    style: { position: "fixed", inset: 0, zIndex: 100, borderRadius: 0, overflow: "hidden", padding: 0 },
    children: [
      t.jsxs("div", { ref: box, style: { position: "absolute", inset: 0 }, onPointerDown: down, onPointerMove: move, onPointerUp: up, onPointerCancel: up, onWheel: wheel, children: [
        pos && t.jsxs("svg", {
          width: dim.w, height: dim.h, viewBox: "0 0 " + dim.w + " " + dim.h,
          role: "img", "aria-label": tr(lang, "Map of nearby drivers", "Mapa de conductores cercanos"), "data-ow": "pdm-svg", "data-vr": Math.round(vr),
          style: { display: "block", touchAction: "none", background: "rgba(128,128,128,.07)" },
          children: [
            [1, 2 / 3, 1 / 3].map((f, i) => t.jsxs("g", { children: [
              t.jsx("circle", { cx, cy, r: RP * f, fill: "none", stroke: "rgba(128,128,128,.4)", strokeDasharray: "3 4" }),
              t.jsx("text", { x: cx + 4, y: cy - RP * f + 12, fontSize: 10, fill: "currentColor", opacity: 0.6, children: ringLabel(vr * f) }),
            ] }, i)),
            t.jsx("circle", { cx, cy, r: 7, fill: "#2563eb", stroke: "#fff", strokeWidth: 2 }),
            t.jsx("text", { x: cx, y: cy + 22, fontSize: 10, textAnchor: "middle", fill: "currentColor", children: tr(lang, "You", "Usted") }),
            shown.map((p) => t.jsx(Car, { x: p.x, y: p.y, sel: !!(selRow && selRow.ref === p.r.ref), label: tr(lang, "Driver nearby. Open card.", "Conductor cerca. Abrir tarjeta."), onPick: () => { setSel(p.r); setView("card"); setNote(null); } }, p.r.ref)),
          ],
        }),
      ] }),
      t.jsxs("div", { style: { ...bar, top: "calc(10px + env(safe-area-inset-top))", pointerEvents: "none" }, children: [
        t.jsx("span", { className: "card", style: { padding: "8px 12px", fontWeight: 800, fontSize: 14, pointerEvents: "auto" }, children: tr(lang, "Drivers near you", "Conductores cerca de usted") }),
        t.jsx("span", { className: "card", role: "status", "data-ow": "pdm-count", style: { padding: "8px 12px", fontSize: 13, fontWeight: 700, pointerEvents: "auto" }, children: fs === "load" ? tr(lang, "Looking…", "Buscando…") : rows.length + (rows.length === 1 ? tr(lang, " driver", " conductor") : tr(lang, " drivers", " conductores")) + (lv === "country" ? tr(lang, " in your country", " en su país") : "") }),
      ] }),
      t.jsxs("div", { style: { position: "absolute", right: 10, top: "calc(64px + env(safe-area-inset-top))", display: "flex", flexDirection: "column", gap: 8, zIndex: 2 }, children: [
        t.jsx("button", { type: "button", className: btnLine + " card", style: { width: 48 }, "aria-label": tr(lang, "Zoom in", "Acercar"), disabled: vr <= 300, onClick: () => setVr((v) => clampV(v / 1.7)), "data-ow": "pdm-zin", children: "+" }),
        t.jsx("button", { type: "button", className: btnLine + " card", style: { width: 48 }, "aria-label": tr(lang, "Zoom out", "Alejar"), disabled: vr >= 250000, onClick: () => setVr((v) => clampV(v * 1.7)), "data-ow": "pdm-zout", children: "\u2212" }),
      ] }),
      (gs === "wait" || gs === "denied" || gs === "none" || msg || note || (fs === "ok" && rows.length === 0) || hidden > 0) && t.jsxs("div", { className: "card", style: { position: "absolute", left: 10, right: 70, top: "calc(112px + env(safe-area-inset-top))", padding: 10, fontSize: 13.5, zIndex: 2 }, children: [
        gs === "wait" && t.jsx("p", { role: "status", children: tr(lang, "Finding where you are…", "Buscando dónde está…") }),
        (gs === "denied" || gs === "none") && t.jsxs("div", { role: "alert", "data-ow": "pdm-noloc", children: [
          t.jsx("p", { style: { fontWeight: 700 }, children: gs === "none" ? tr(lang, "This device cannot share a location.", "Este dispositivo no puede compartir la ubicación.") : tr(lang, "Allow your location so we can show drivers near you.", "Permita su ubicación para mostrar conductores cerca de usted.") }),
          t.jsx("button", { type: "button", className: "btn-primary", style: { marginTop: 8 }, onClick: locate, children: tr(lang, "Try again", "Intentar de nuevo") }),
        ] }),
        msg && t.jsx("p", { role: "alert", "data-ow": "pdm-msg", style: { fontWeight: 700 }, children: msg }),
        fs === "ok" && rows.length === 0 && t.jsx("p", { "data-ow": "pdm-empty", children: lv === "country" ? tr(lang, "No drivers online in your country right now.", "No hay conductores en línea en su país ahora.") : tr(lang, "No drivers close by right now. Zoom out to look wider.", "No hay conductores cerca ahora. Aleje para buscar más lejos.") }),
        hidden > 0 && t.jsx("p", { style: { opacity: 0.75 }, children: tr(lang, hidden + " more outside this view. Zoom out to see them.", hidden + " más fuera de esta vista. Aleje para verlos.") }),
        note && t.jsx("p", { role: "status", "data-ow": "pdm-note-msg", style: { fontWeight: 700 }, children: note }),
      ] }),
      t.jsxs("div", { style: { position: "absolute", left: 10, right: 10, bottom: "calc(10px + env(safe-area-inset-bottom))", zIndex: 2 }, children: [
        t.jsx("p", { style: { fontSize: 11.5, opacity: 0.65, textAlign: "center", marginBottom: 6 }, children: tr(lang, "Cars show the area a driver is in, not the exact spot.", "Los carros muestran la zona del conductor, no el lugar exacto.") }),
        t.jsx("button", { type: "button", className: "btn-primary w-full", "data-ow": "pdm-back-list", onClick: onClose, children: tr(lang, "Back to list", "Volver a la lista") }),
      ] }),
      view === "card" && selRow && t.jsx(MiniCard, { lang, row: selRow, onClose: () => setView("map"), onExpand: () => setView("passport"), onReserve: () => setView("reserve"), onGone: () => { setNote(tr(lang, "That driver is no longer available.", "Ese conductor ya no está disponible.")); load(); } }),
      view === "passport" && selRow && t.jsx(Passport, { lang, row: selRow, onBack: () => setView("card") }),
      view === "reserve" && selRow && pos && t.jsx(PdmReserve, { lang, row: selRow, pos, onClose: () => setView("card"), onGone: (w) => { setView("map"); setNote(w === "moved" ? tr(lang, "Your pickup moved. Pick a driver again.", "Su recogida cambió. Elija un conductor de nuevo.") : tr(lang, "That driver is no longer available. Pick another.", "Ese conductor ya no está disponible. Elija otro.")); w === "moved" && locate(); load(); }, onDone: (id) => nav(lnk("oneride", "/r/" + id), { replace: !0 }) }),
    ],
  });
}

export default function PickDriverMap() {
  const { lang } = useLang();
  const nav = useNav();
  if (!pdmUi()) return t.jsx("div", { className: "p-4", "data-ow": "pdm-off", children: t.jsx("p", { children: tr(lang, "The driver map is not available yet.", "El mapa de conductores aún no está disponible.") }) });
  return t.jsx(PdmMapOverlay, { lang, onClose: () => nav(lnk("oneride", "/drivers")) });
}

/* ---------- driver side: consent + foreground heartbeat ---------- */
const devId = () => {
  try {
    let d = localStorage.getItem("ow-pdm-dev");
    if (!d || d.length < 8) {
      d = "w" + Array.from(crypto.getRandomValues(new Uint8Array(12))).map((b) => b.toString(16).padStart(2, "0")).join("");
      localStorage.setItem("ow-pdm-dev", d);
    }
    return d;
  } catch {
    return "w" + Math.random().toString(16).slice(2).padEnd(16, "0");
  }
};

export function PdmDriverConsent({ lang, userId }) {
  const ck = "ow-pdm-c:" + userId;
  const [on, setOn] = R.useState(() => {
    try {
      return localStorage.getItem(ck) === String(NOTICE);
    } catch {
      return !1;
    }
  });
  const [busy, setBusy] = R.useState(!1);
  const [err, setErr] = R.useState(null);
  const [hb, setHb] = R.useState("idle");
  const lock = R.useRef(!1);
  const S = R.useRef({ lease: null, seq: 0, fix: null, watch: null, timer: null, retry: null, gen: 0 });

  const stop = R.useCallback((quiet) => {
    const s = S.current;
    s.gen++;
    clearInterval(s.timer);
    clearTimeout(s.retry);
    s.timer = s.retry = null;
    if (s.watch != null && navigator.geolocation) navigator.geolocation.clearWatch(s.watch);
    s.watch = null;
    const l = s.lease;
    s.lease = null;
    if (l) Promise.resolve(sb.rpc("ride_driver_map_stop", { p_lease: l })).catch(() => {});
    quiet || setHb("idle");
  }, []);

  const start = R.useCallback(async () => {
    const s = S.current;
    stop(!0);
    const my = s.gen;
    if (!navigator.geolocation) return setHb("nogps");
    setHb("start");
    try {
      const r = await sb.rpc("ride_driver_map_lease_start", { p_device: devId(), p_mode: "foreground", p_permission: "while_in_use", p_notice_version: NOTICE });
      if (my !== s.gen) return;
      const o = first(r && r.data);
      if (r && r.error) {
        setHb(kind(r.error) === "disabled" ? "disabled" : "error");
        s.retry = setTimeout(() => my === s.gen && start(), 60000);
        return;
      }
      if (!o || !o.ok) {
        const w = o && o.reason;
        if (w === "no_consent" || w === "no_background_consent") {
          try {
            localStorage.removeItem(ck);
          } catch {}
          setOn(!1);
          return setHb("idle");
        }
        if (w === "disabled") return setHb("disabled");
        if (w === "not_online") {
          setHb("offline");
          s.retry = setTimeout(() => my === s.gen && start(), 45000);
          return;
        }
        if (w === "no_vehicle" || w === "not_eligible") return setHb("noveh");
        setHb("error");
        s.retry = setTimeout(() => my === s.gen && start(), 60000);
        return;
      }
      s.lease = o.lease_id;
      s.seq = Number(o.seq) || 0;
      s.watch = navigator.geolocation.watchPosition(
        (p) => {
          s.fix = { lat: p.coords.latitude, lng: p.coords.longitude, acc: p.coords.accuracy, at: Date.now() };
        },
        () => my === s.gen && setHb("denied"),
        { enableHighAccuracy: !0, maximumAge: 10000, timeout: 20000 },
      );
      const beat = async () => {
        const f = s.fix;
        if (my !== s.gen || !s.lease) return;
        if (!f || Date.now() - f.at > 30000) return setHb("gps");
        if (f.acc > 500) return setHb("gps");
        s.seq += 1;
        try {
          const b = await sb.rpc("ride_driver_map_beat", { p_lease: s.lease, p_seq: s.seq, p_lat: f.lat, p_lng: f.lng, p_acc_m: Math.max(0, Math.round(f.acc)), p_client_ts: new Date(f.at).toISOString(), p_permission: "while_in_use" });
          if (my !== s.gen) return;
          const q = first(b && b.data);
          if (b && b.error) return setHb("error");
          if (q && q.ok) return setHb("live");
          const w = q && q.reason;
          if (w === "lease_superseded") {
            stop(!0);
            return setHb("other");
          }
          if (w === "lease_expired" || w === "permission_changed" || w === "not_eligible") return void start();
          if (w === "outside_market") return setHb("market");
          setHb("gps");
        } catch {
          my === s.gen && setHb("error");
        }
      };
      s.timer = setInterval(beat, 20000);
      setTimeout(beat, 2500);
    } catch {
      if (my === s.gen) {
        setHb("error");
        s.retry = setTimeout(() => my === s.gen && start(), 60000);
      }
    }
  }, [ck, stop]);

  R.useEffect(() => {
    if (!on) return void stop();
    const vis = () => (document.visibilityState === "visible" ? start() : stop());
    const pres = () => start();
    vis();
    document.addEventListener("visibilitychange", vis);
    window.addEventListener("ow-presence-saved", pres);
    return () => {
      document.removeEventListener("visibilitychange", vis);
      window.removeEventListener("ow-presence-saved", pres);
      stop(!0);
    };
  }, [on, start, stop]);

  async function flip() {
    if (lock.current) return;
    lock.current = !0;
    setBusy(!0);
    setErr(null);
    const want = !on;
    try {
      const r = await sb.rpc("ride_driver_map_consent_set", { p_accept: want, p_notice_version: NOTICE, p_background: !1 });
      const o = first(r && r.data);
      if (r && r.error) throw r.error;
      if (!o || !o.ok) {
        const w = o && o.reason;
        setErr(
          w === "disabled" ? tr(lang, "This is not available yet.", "Esto aún no está disponible.")
          : w === "not_a_driver" ? tr(lang, "Only drivers can turn this on.", "Solo los conductores pueden activarlo.")
          : tr(lang, "That did not save. Try again.", "No se guardó. Intente de nuevo."),
        );
        return;
      }
      try {
        want ? localStorage.setItem(ck, String(NOTICE)) : localStorage.removeItem(ck);
      } catch {}
      setOn(want);
    } catch {
      setErr(tr(lang, "That did not save. Try again.", "No se guardó. Intente de nuevo."));
    } finally {
      lock.current = !1;
      setBusy(!1);
    }
  }

  const hbTxt = {
    live: tr(lang, "Riders can see where you are.", "Los pasajeros pueden ver dónde está."),
    start: tr(lang, "Starting…", "Iniciando…"),
    offline: tr(lang, "Turn Online on above to be shown.", "Active En línea arriba para aparecer."),
    gps: tr(lang, "Waiting for a good GPS signal.", "Esperando una buena señal de GPS."),
    denied: tr(lang, "Location is blocked for this app. Allow it in settings.", "La ubicación está bloqueada. Permítala en ajustes."),
    nogps: tr(lang, "This device cannot share a location.", "Este dispositivo no puede compartir la ubicación."),
    other: tr(lang, "You are shown from another device.", "Aparece desde otro dispositivo."),
    market: tr(lang, "You are outside an open area, so riders cannot see you.", "Está fuera de una zona abierta, los pasajeros no lo ven."),
    noveh: tr(lang, "Add your car first.", "Primero agregue su carro."),
    disabled: tr(lang, "Not available yet.", "Aún no está disponible."),
    error: tr(lang, "Could not reach the server. Trying again.", "No se pudo conectar. Reintentando."),
    idle: "",
  }[hb];

  const sw = (checked, disabled, onClick, ow, label) =>
    t.jsx("button", { type: "button", role: "switch", "aria-checked": checked, "aria-label": label, disabled, onClick, "data-ow": ow, style: { width: 52, height: 32, borderRadius: 16, flex: "none", position: "relative", border: "1px solid rgba(128,128,128,.5)", background: checked ? "#14b8a6" : "rgba(128,128,128,.25)", opacity: disabled ? 0.55 : 1 }, children: t.jsx("span", { style: { position: "absolute", top: 3, left: checked ? 23 : 3, width: 24, height: 24, borderRadius: 12, background: "#fff", transition: "left .15s" } }) });

  return t.jsxs("section", {
    "data-ow": "pdm-consent",
    className: "card mt-3 !p-4 lg:mt-4",
    children: [
      t.jsx("h2", { style: { fontSize: 16, fontWeight: 800 }, children: tr(lang, "Show me on the rider map", "Mostrarme en el mapa de pasajeros") }),
      t.jsx("p", { "data-ow": "pdm-notice", style: { marginTop: 4, fontSize: 13.5, lineHeight: 1.5, opacity: 0.8 }, children: tr(lang, "While you are online, people looking for a ride can see roughly where you are. They see the area, not your exact spot. They see your name and car only when they tap you. Turn this off any time.", "Mientras esté en línea, quienes buscan un viaje pueden ver más o menos dónde está. Ven la zona, no su lugar exacto. Ven su nombre y su carro solo si lo tocan. Puede apagarlo cuando quiera.") }),
      t.jsxs("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, marginTop: 12 }, children: [
        t.jsx("span", { style: { fontWeight: 700, fontSize: 14 }, children: on ? tr(lang, "On", "Activado") : tr(lang, "Off", "Apagado") }),
        sw(on, busy, flip, "pdm-consent-switch", tr(lang, "Show me on the rider map", "Mostrarme en el mapa de pasajeros")),
      ] }),
      t.jsxs("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, marginTop: 12 }, children: [
        t.jsxs("div", { children: [
          t.jsx("div", { style: { fontWeight: 700, fontSize: 14 }, children: tr(lang, "Also when the app is closed", "También con la app cerrada") }),
          t.jsx("div", { "data-ow": "pdm-bg-note", style: { fontSize: 12.5, opacity: 0.7 }, children: tr(lang, "Needs the phone app. Not available here yet.", "Requiere la app del teléfono. Aún no disponible aquí.") }),
        ] }),
        sw(!1, !0, () => {}, "pdm-bg-switch", tr(lang, "Also when the app is closed", "También con la app cerrada")),
      ] }),
      t.jsx("p", { style: { marginTop: 8, fontSize: 12.5, opacity: 0.7 }, children: tr(lang, "In the browser you are shown only while this screen is open.", "En el navegador aparece solo mientras esta pantalla está abierta.") }),
      on && hbTxt && t.jsx("p", { role: "status", "data-ow": "pdm-status", "data-state": hb, style: { marginTop: 8, fontSize: 13.5, fontWeight: 700 }, children: hbTxt }),
      err && t.jsx("p", { role: "alert", style: { marginTop: 8, fontSize: 13.5, fontWeight: 700, color: "#dc2626" }, children: err }),
    ],
  });
}
