import { SideSwitch as OWSIDE } from "./RideGlass-mx84-or46-or50.js";
import{OwDriverIdStep as OWDID,owState as OWIDST}from"./OwDriverId-drv5.js";
import{OwSeatsBox as OWSEATS1}from"./OwSeats-drv5.js";
import{OwBgConsent as OWBGC,owBgConsentState as OWBGS}from"./OwBgConsent-fix1-or52-v4.js";
import{OwLicence as OWLIC,owLicRead as OWLRD,owLicState as OWLST,owLicWord as OWLWD}from"./OwLicence-appr1.js";
import{OWA,OWBAD,OWHC,owHcSet,owBadSet,owHas,owLocked,owDraftMode,owAppRead,owAppUse,owAppSubmit,owDraftSave,owOver,owLockWord,owTermsOn,OwLock,OwSec,OwTerms,OwAppStatus,OwSent,owToStatus,owActive,owChanging,owLicDue,owAppOpen,OwApprovals,OwCarNow}from"./OwDrvApp-fix1-v4.js";
import{OwMeBox as OWME}from"./index-DpAwH6VP.js";
import {
  b as Y,
  u as q,
  a as l,
  g as V,
  h as B,
  j as a,
  b7 as D,
  W as t,
  k as F,
  eC as G,
  L as LK,
  y as PP,
  s as OWSB,
  ci as OWUP,
} from "./index-DpAwH6VP.js";
import { a as H } from "./FormKit-CdaQpvDx.js";
import { d as $, x as OWX } from "./country-C30ONZn-.js";
import {
  g as E,
  n as O,
  s as U,
  r as z,
  v as J,
  b as K,
  d as Q,
  owClsList as CL,
  owClsName as CN,
  owClsGuess as CG,
  owClsInfo as CI,
  owLuxInfo as LI,
  owAiQueue as AQ,
  owRadioKey as RK,
} from "./data-bus1.js";
import "./PhotoNote-Cp7tTAl9.js";
import { DriverDash as OWDASH } from "./DriverDash-dash2-mx49-mx50-mx61-mx62-mx65-or21-or41-or42-or43-mx84-or46-or48-or50-v4-mx91-mx93-or63-or65-let1.js";
import { OwDriverTop as OWDTOP } from "./Home-or2-mx49-mx61-mx62-mx74-or35-or37-or39-or48-or60-mx91-or63.js";
import {
  OwDate as OWD,
  OwCarStatus as OWCS,
  owToday as OWTD,
  owDraftsLoadX as OWDLX,
  owDraftGet as OWDG,
  owDraftPut as OWDP,
  owDraftDel as OWDD,
  owAttGet as OWAG,
  owAttSet as OWAS,
  owDraftRev as OWRV,
  owAttClear as OWAC,
  owDraftsSub as OWDSUB,
  owReg as OWREG,
  owRegSet as OWRS,
} from "./OwCarKit-ux3.js";
function owRdTR(i) {
  return Promise.race([
    owRd(i),
    new Promise((_, r) => setTimeout(() => r(new Error("owRd timeout")), 12e3)),
  ]);
}
async function owRd(i) {
  const { data: r, error: t } = await OWSB.from("ride_vehicle_checks")
    .select("id, status, reason, created_at")
    .eq("vehicle_id", i)
    .order("created_at", { ascending: !1 })
    .limit(1)
    .maybeSingle();
  if (t) throw t;
  return r ?? null;
}
/* Unresolved car removal, shared by the My car page and the Send card. Only "unknown" is stored: it blocks conflicting writes. */
const owRm = { uid: null, id: null };
const owRmGet = (uid, id) => !!(uid && id && owRm.uid === uid && owRm.id === id);
const owRmSet = (uid, id) => {
  owRm.uid = uid || null;
  owRm.id = id || null;
  OWREG.subs.forEach((f) => {
    try {
      f();
    } catch {}
  });
};
/* Removes exactly one car: the filter carries BOTH the owner and the exact vehicle id, so one atomic DELETE can never take a
   different row. Returns how many rows it removed. Throws on ANY error: the caller always reads the owner's row back and reconciles,
   so a lost reply can never be mistaken for "the car is gone". */
async function owDelCar(uid, id) {
  if (!uid || !id) throw new Error("no target");
  const { data: r, error: er } = await OWSB.from("ride_vehicles").delete().eq("owner_id", uid).eq("id", id).select("id");
  if (er) throw er;
  try {
    localStorage.removeItem("ow_ride_cls_" + uid);
  } catch {}
  return Array.isArray(r) ? r.length : -1;
}
/* Saves the car without ever writing over a different row.
   Add (no known car): INSERT only. The owner already has a row (unique conflict, or it is there on readback) -> {t:"exists", row}: nothing was written.
   Edit (known car id): UPDATE with the owner AND the explicit vehicle id. Zero rows -> {t:"gone"} or {t:"other", row} after a readback.
   After a transport error the row is read back: it counts as saved only when it holds what we tried to save. */
async function owSaveCar(uid, r, ex) {
  /* drv2: an approved driver with an edit granted writes a draft; the live car is not touched */
  if (owDraftMode() && ex && ex.id) {
    await owDraftSave({ year: r.year, make: r.make.trim(), model: r.model.trim(), colour: r.colour.trim(), plate: O(r.plate) });
    const row = await E(uid);
    return row && row.id === ex.id ? { t: "ok", row: row } : row ? { t: "other", row: row } : { t: "absent", id: ex.id };
  }
  const a = {
    year: r.year,
    make: r.make.trim(),
    model: r.model.trim(),
    colour: r.colour.trim(),
    plate: O(r.plate),
    service_type: r.serviceType,
    operation_card: null,
  };
  const same = (x) =>
    x && x.year === a.year && x.make === a.make && x.model === a.model && x.colour === a.colour && x.plate === a.plate && x.service_type === a.service_type;
  const isPg = (er) => /^([0-9A-Z]{5}|PGRST\d{3})$/.test(String((er && er.code) ?? ""));
  const exId = ex && ex.id ? ex.id : "";
  /* the structured attempt (owner, kind, target id, normalized fields, receipt class): the caller keeps it so a read-only Check again
     can judge the owner's row against exactly what was tried. rc: pos | zero | lost | conflict | pg | none. */
  const att = { owner: uid, kind: exId ? "edit" : "add", id: exId || null, fields: a, rc: "none" };
  let er = null,
    n = 0,
    savedId = "";
  try {
    if (exId) {
      const q = await OWSB.from("ride_vehicles").update(r.ac ? { ...a, ac_confirmed_at: new Date().toISOString() } : a).eq("owner_id", uid).eq("id", exId).select("id");
      er = q.error;
      n = Array.isArray(q.data) ? q.data.length : 0;
      savedId = exId;
    } else {
      const q = await OWSB.from("ride_vehicles").insert({ ...a, owner_id: uid, ...(r.ac ? { ac_confirmed_at: new Date().toISOString() } : {}) }).select("id");
      er = q.error;
      n = Array.isArray(q.data) ? q.data.length : 0;
      savedId = n && q.data[0] ? q.data[0].id : "";
    }
  } catch (x) {
    er = x || new Error("save failed");
  }
  att.rc = er ? (isPg(er) ? (String(er.code) === "23505" ? "conflict" : "pg") : "lost") : n > 0 ? "pos" : "zero";
  if (n > 0 && savedId) att.id = savedId;
  n > 0 && window.dispatchEvent(new Event("ow:car-saved"));
  if (!er && n > 0) {
    /* a positive receipt is NOT the canonical result: read the owner's row and judge it on its own */
    const rcId = exId || savedId;
    let row,
      rd = !0;
    try {
      row = await E(uid);
    } catch {
      rd = !1;
    }
    if (!rd) return { t: "unconfirmed", id: rcId, att: att };
    if (!row) return { t: "absent", id: rcId };
    if (row.id === rcId) return { t: "ok", row: row };
    return { t: "other", row: row };
  }
  let cur,
    rb = !0;
  try {
    cur = await E(uid);
  } catch {
    rb = !1;
  }
  if (!rb) {
    /* only a definite, evaluated rejection may fail plainly. A lost or unevaluated reply, a zero-row result or a conflict with a failed
       authority read is UNKNOWN: the caller holds every write behind a read-only Check again. */
    if (er && isPg(er) && !/^23505$/.test(String(er.code))) throw er;
    return { t: "unconfirmed", id: exId || null, att: att };
  }
  if (exId) {
    if (!cur) return { t: "absent", id: exId };
    if (cur.id !== exId) return { t: "other", row: cur };
    if (same(cur) && (!er || !isPg(er))) return { t: "ok", row: cur };
    if (er && isPg(er) && !/^23505$/.test(String(er.code))) throw er;
    /* the row still holds exactly what it held before our attempt: nothing happened, a plain retry is safe */
    if (ex && cur.year === ex.year && cur.make === ex.make && cur.model === ex.model && cur.colour === ex.colour && cur.plate === ex.plate)
      throw er || new Error("save failed");
    /* the same car holds a newer or different state: show it, never write over it */
    return { t: "newer", row: cur };
  }
  /* Add: a row is there. It is "ok" only when the insert's reply was lost (transport error) and the row holds exactly what we tried to add. */
  if (cur) return er && !isPg(er) && same(cur) ? { t: "ok", row: cur } : { t: "exists", row: cur };
  throw er || new Error("save failed");
}
const OWCLS = [...CL, "bus"];
/* class1: Regular and Van no longer exist. Regular is Sedan; Van is Large SUV. */
const owCls1 = (k) => (k === "regular" || k === "sedan" ? "comfort" : k);
const owCN = (e, k) => (k === "bus" ? t(e, "Bus", "Bus") : CN(e, owCls1(k), !1));
const owCI = (e, k) =>
  k === "bus"
    ? t(
        e,
        "A private bus that groups hire. More than 8 seats. Passengers cannot book buses yet.",
        "Un bus privado que los grupos contratan. Más de 8 puestos. Los pasajeros aún no pueden reservar buses.",
      )
    : CI(e, owCls1(k));
const owNrm = (s) =>
  String(s || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
const OWRK = "ow-ride-car-req-draft";
const OWPMK = "ow-ride-car-req-pend";
const owChip =
  "rounded-full bg-teal/15 px-2 py-0.5 text-[10.5px] font-bold uppercase tracking-wide text-teal-deep dark:text-teal";
let owSub = { sig: "", key: "" };
function owKey(sg) {
  if (owSub.sig !== sg) {
    let k = "";
    try {
      k = (
        typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : ""
      ).replace(/-/g, "");
    } catch {}
    if (k.length < 8)
      k = Date.now().toString(36) + Math.random().toString(36).slice(2, 12);
    owSub = { sig: sg, key: k.slice(0, 48) };
  }
  return owSub.key;
}
const OWPK = "ow-ride-car-pending-v1:";
function owPendGet(id) {
  try {
    const x = JSON.parse(localStorage.getItem(OWPK + id) || "null");
    return x &&
      typeof x.key === "string" &&
      Array.isArray(x.ph) &&
      Number.isInteger(x.out)
      ? x
      : null;
  } catch {
    return null;
  }
}
function owPendSet(id, x) {
  try {
    x
      ? localStorage.setItem(OWPK + id, JSON.stringify(x))
      : localStorage.removeItem(OWPK + id);
  } catch {}
}
/* car2 (Lee, 23 Dec 16:57): when Submit sends the photos, only the line under Submit speaks. */
let owSubm = !1;
async function owCheck(ph, out, fk) {
  if (owDraftMode()) {
    try {
      await owDraftSave({ photos: ph, outside: out });
    } catch (x) {
      throw Object.assign(new Error((x && x.message) || "check_unavailable"), { check: !0, definite: !!(x && x.code) });
    }
    OWA.sentAt = Date.now();
    return { id: "draft", status: "needs_review", reason: null };
  }
  const key = fk || owKey(ph.join("|") + "#" + out),
    { data: d, error: er } = await OWSB.functions.invoke("ride-vehicle-check", {
      body: { photos: ph, outside: out, key },
    });
  if (er) {
    let b = null;
    try {
      b = er.context ? await er.context.json() : null;
    } catch {}
    if (b && b.status) {
      if (b.status !== "error") owSub = { sig: "", key: "" };
      return { status: b.status, reason: b.reason ?? null };
    }
    throw Object.assign(new Error((b && b.error) || "check_unavailable"), {
      check: !0,
      definite: !!(b && b.error),
    });
  }
  owSub = { sig: "", key: "" };
  OWA.sentAt = Date.now();
  return d;
}
/* My car polish: puts the compact Edit button on the same row as the car type. */
const OWPILL = "inline-flex min-h-[32px] items-center rounded-full px-3 text-[14px] font-bold";
function OwType({ e, r, MK, c, act, after }) {
  const [pv, setPv] = l.useState(null),
    sq = l.useRef(0),
    y = Number(r.year),
    ok =
      r.make.trim().length > 0 &&
      r.model.trim().length > 0 &&
      Number.isInteger(y) &&
      y >= 1980 &&
      y <= new Date().getFullYear() + 1,
    key = ok ? owNrm(r.make) + "|" + owNrm(r.model) + "|" + y + "|" + MK : "";
  const dirty =
    !c ||
    owNrm(c.make) !== owNrm(r.make) ||
    owNrm(c.model) !== owNrm(r.model) ||
    Number(c.year) !== y;
  l.useEffect(() => {
    const my = ++sq.current;
    if (!ok) {
      setPv(null);
      return;
    }
    const lg = () => {
        const z = CG(r.make, r.model, y, MK);
        return z
          ? {
              k: key,
              cls: owCls1(z.cls),
              lux: !!z.lux,
              listed: !!(z.listed || z.ai),
              seats: null,
            }
          : { k: key, cls: "comfort", lux: !1, listed: !1, seats: null };
      },
      tm = setTimeout(() => {
        OWSB.rpc("ride_classify_car", {
          p_make: r.make.trim(),
          p_model: r.model.trim(),
          p_year: y,
          p_market: MK,
        }).then(
          ({ data: d, error: er }) => {
            if (my !== sq.current) return;
            const x = Array.isArray(d) ? d[0] : d;
            if (er || !x) setPv(lg());
            else
              setPv({
                k: key,
                cls: owCls1(x.cls),
                lux: !!x.lux_eligible,
                listed: !!x.listed,
                seats: x.seats,
              });
          },
          () => {
            if (my === sq.current) setPv(lg());
          },
        );
      }, 350);
    return () => {
      sq.current++;
      clearTimeout(tm);
    };
  }, [key]);
  const fresh = ok && pv && pv.k === key ? pv : null,
    saved = !dirty && c && c.vehicle_class ? owCls1(c.vehicle_class) : null,
    cls = saved || (fresh ? fresh.cls : null),
    luxNow = !!(saved && c.is_luxury),
    luxSoon =
      !luxNow && !!(fresh && fresh.lux) && !(!dirty && c && c.verified_at),
    unlisted = !!(fresh && !fresh.listed),
    wait = ok && !cls;
  return a.jsxs("div", {
    "data-ow": "ride-car-class",
    children: [
      act
        ? cls
          ? a.jsxs("div", {
              "data-ow": "ride-car-class-auto",
              className: "flex flex-wrap items-center gap-2",
              children: [
                a.jsx("span", { "data-ow": "ride-car-type", className: OWPILL, style: { background: "rgba(20,184,166,.16)" }, children: owCN(e, cls) }),
                a.jsx("span", {
                  "data-ow": "ride-car-lux",
                  "data-lux": luxNow ? "1" : luxSoon ? "soon" : "0",
                  className: OWPILL,
                  style: { background: luxNow || luxSoon ? "rgba(20,184,166,.16)" : "rgba(128,128,128,.14)" },
                  children: luxNow ? t(e, "Luxury: Yes", "Lujo: Sí") : luxSoon ? t(e, "Luxury after approval", "Lujo al aprobar") : t(e, "Luxury: No", "Lujo: No"),
                }),
              ],
            })
          : a.jsx("p", { "data-ow": wait ? "ride-car-class-wait" : void 0, "aria-live": "polite", className: "text-[13px] opacity-65", children: t(e, "Checking this car…", "Revisando este carro…") })
        : null,
      a.jsx("p", {
        "data-ow": "ride-car-class-note",
        "aria-live": "polite",
        className: act ? "mt-2 text-[12.5px] leading-snug opacity-60" : "text-[13.5px] leading-snug opacity-75",
        children:
          unlisted && !(c && !dirty && c.verified_at)
            ? t(e, "We do not have this model yet. It starts as Sedan while we check.", "Aún no tenemos este modelo. Empieza como Sedán mientras lo revisamos.")
            : act
              ? t(e, "We set the type from your car. It sets the price passengers pay.", "Asignamos el tipo según su carro. De él depende el precio que paga el pasajero.")
              : cls
                ? a.jsxs(a.Fragment, { children: [t(e, "Your car type is ", "El tipo de su carro es "), a.jsx("b", { children: owCN(e, cls) + (luxNow || luxSoon ? t(e, ", luxury", ", lujo") : "") }), t(e, ". If it looks wrong, you can ask us to change it after you save.", ". Si no es correcto, puede pedir el cambio después de guardar.")] })
                : t(e, "We'll assign your car type from what you enter above. If it looks wrong, you can ask us to change it after you save.", "Asignamos el tipo de su carro según los datos de arriba. Si no es correcto, puede pedir el cambio después de guardar."),
      }),
      after || null,
      cls === "bus" ? a.jsx(LK, { to: "/rides/tours/mine", "data-ow": "bus-tours", className: "ow-tap mt-3 grid min-h-12 w-full place-items-center rounded-2xl bg-ink/5 px-4 text-[15px] font-extrabold dark:bg-white/10", children: t(e, "Sell seats on this bus", "Vender puestos en este bus") }) : null,
      act && c && !dirty ? a.jsx(OWSEATS1, { lang: e, k: (c.id || "") + "|" + owNrm(c.make) + "|" + owNrm(c.model) + "|" + Number(c.year) + "|" + cls, mode: "always",
        onState: (x) => owSS("seats", x),
        over: c.owDraft ? { have: c.owSeats || (c.owNewCar ? null : void 0), max: c.owNewCar ? (cls === "bus" ? 48 : cls === "van" ? 15 : 8) : 0 } : null,
        save: c.owDraft
          ? async (x) => {
              try {
                await owDraftSave({ seats: x });
                return {};
              } catch (z) {
                return { error: z };
              }
            }
          : null }) : null,
    ],
  });
}
function owSMap(k) {
  try {
    const x = JSON.parse(sessionStorage.getItem(k) || "null");
    return x && x.v === 2 && x.m && typeof x.m === "object" ? x.m : {};
  } catch {
    return {};
  }
}
function owSPut(k, id, val) {
  try {
    const m = owSMap(k);
    val ? (m[id] = val) : delete m[id];
    Object.keys(m).length
      ? sessionStorage.setItem(k, JSON.stringify({ v: 2, m }))
      : sessionStorage.removeItem(k);
  } catch {}
}
/* Draft and marker are bound to the exact owner + vehicle. A value with no vehicle identity (old format) is never read. */
const owSId = (o, v) => (o && v ? String(o) + "|" + String(v) : "");
function owDraftGet(o, v) {
  const k = owSId(o, v);
  return k ? owSMap(OWRK)[k] || null : null;
}
function owDraftSet(o, v, x) {
  const k = owSId(o, v);
  k && owSPut(OWRK, k, x);
}
function owPmGet(o, v) {
  const k = owSId(o, v);
  return k ? owSMap(OWPMK)[k] || null : null;
}
function owPmSet(o, v, m) {
  const k = owSId(o, v);
  k && owSPut(OWPMK, k, m);
}
/* CarFlow11: operation ids, receipts, normalised reason, verified marker write. */
const owNorm = (x) => String(x ?? "").replace(/\s+/g, " ").trim();
let OWV2 = null; /* null = not known yet, true = server has the v2 contract, false = legacy server */
const owUuid = () => {
  try {
    if (crypto.randomUUID) return crypto.randomUUID();
  } catch {}
  const b = new Uint8Array(16);
  crypto.getRandomValues(b);
  b[6] = (b[6] & 15) | 64;
  b[8] = (b[8] & 63) | 128;
  const h = Array.from(b, (n) => n.toString(16).padStart(2, "0")).join("");
  return h.slice(0, 8) + "-" + h.slice(8, 12) + "-" + h.slice(12, 16) + "-" + h.slice(16, 20) + "-" + h.slice(20);
};
const owNoV2 = (x) =>
  !!x &&
  (["PGRST202", "PGRST205", "42883", "42P01"].includes(String(x.code ?? "")) ||
    /could not find the (function|table)/i.test(String(x.message ?? "")));
const owDefinite = (x) => /^([0-9A-Z]{5}|PGRST\d{3})$/.test(String((x && x.code) ?? ""));
/* A marker counts as stored only if it reads back. If storage refuses it, nothing is sent. */
function owPmSetV(o, v, m) {
  const k = owSId(o, v);
  if (!k) return !1;
  owSPut(OWPMK, k, m);
  const g = owSMap(OWPMK)[k];
  return !!g && g.op === m.op;
}
function OwReq({ e, c, o, inline }) {
  const vid = c.id,
    dr = owDraftGet(o, vid) || {},
    [open, setOpen] = l.useState(!!dr.open),
    [to, setTo] = l.useState(dr.to || ""),
    [lx, setLx] = l.useState(!!dr.lx),
    [why, setWhy] = l.useState(dr.why || ""),
    [req, setReq] = l.useState(void 0),
    [bz, setBz] = l.useState(!1),
    [er, setEr] = l.useState(null),
    [le, setLe] = l.useState(!1),
    [unc, setUnc] = l.useState(!1),
    [amb, setAmb] = l.useState(!1),
    [rt, setRt] = l.useState(!1),
    [unr, setUnr] = l.useState(null),
    bzr = l.useRef(!1),
    sq = l.useRef(0),
    alive = l.useRef(!0),
    pnd = l.useRef(owPmGet(o, vid)),
    cur = owCls1(c.vehicle_class || "comfort");
  /* One authoritative read of THIS vehicle's latest request. A row for any other vehicle is never accepted. */
  const fetchRow = () =>
    OWSB.from("ride_car_class_requests")
      .select(
        "id, rev, vehicle_id, to_class, to_luxury, status, reason, decision_note, created_at, decided_at",
      )
      .eq("owner_id", o)
      .eq("vehicle_id", vid)
      .order("created_at", { ascending: !1 })
      .limit(1)
      .maybeSingle()
      .then(({ data: d, error: x }) => ({
        d: d && d.vehicle_id === vid ? d : null,
        x,
      }));
  /* The marker is settled only by a row that is NEW compared with the one we saw when we sent. */
  const owSame = (d, b) => !!(d && b && d.id === b.id && (d.rev ?? null) === (b.rev ?? null));
  const owSettled = (pp, d) =>
    pp.k === "c"
      ? !!d &&
        d.status === "pending" &&
        d.to_class === pp.to &&
        !!d.to_luxury === !!pp.lx &&
        !owSame(d, pp.b) &&
        (pp.rs == null || owNorm(d.reason) === pp.rs)
      : !d || d.status !== "pending" || (!!pp.b && d.id !== pp.b.id);
  /* Receipt for one operation: null = none (never arrived, or still in flight), throws on a read failure. */
  const owReceipt = async (op) => {
    const { data: r, error: x } = await OWSB.from("ride_car_class_request_ops")
      .select("op_id, kind, state, why, request_id, request_rev")
      .eq("owner_id", o)
      .eq("op_id", op)
      .maybeSingle();
    if (x) {
      if (owNoV2(x)) {
        OWV2 = !1;
        return void 0;
      }
      throw x;
    }
    return r || null;
  };
  const owClearMark = () => {
    pnd.current = null;
    owPmSet(o, vid, null);
  };
  const owCloseForm = () => {
    owDraftSet(o, vid, null);
    setOpen(!1);
    setTo("");
    setLx(!1);
    setWhy("");
  };
  const msgChanged = () =>
    t(e, "Your request changed. Check it, then try again.", "Su solicitud cambió. Revísela e intente de nuevo.");
  const load = () => {
    const my = ++sq.current;
    setRt(!0);
    return fetchRow().then(
      async ({ d, x }) => {
        if (my !== sq.current || !alive.current) return;
        if (x) {
          setRt(!1);
          setLe(!0);
          return;
        }
        const pp = pnd.current;
        let rc = void 0;
        if (pp && pp.op && OWV2 !== !1) {
          try {
            rc = await owReceipt(pp.op);
          } catch {
            if (my === sq.current && alive.current) {
              setRt(!1);
              setLe(!0);
            }
            return;
          }
          if (my !== sq.current || !alive.current) return;
        }
        setRt(!1);
        setLe(!1);
        setUnc(!1);
        setAmb(!1);
        setReq(d ?? null);
        if (!pp) {
          setUnr(null);
          return;
        }
        const useRc = rc !== void 0 && OWV2 !== !1;
        const settled = useRc ? !!rc && rc.state === "applied" : owSettled(pp, d);
        if (settled) {
          owClearMark();
          setUnr(null);
          setEr(null);
          if (pp.k === "c") owCloseForm();
        } else if (useRc && rc && rc.state === "conflict") {
          /* the server refused this operation and will never apply it: keep the text, show what is saved */
          owClearMark();
          setUnr(null);
          setEr(rc.why === "vehicle_changed" ? t(e, "Your car changed. Check it, then try again.", "Su carro cambió. Revíselo e intente de nuevo.") : msgChanged());
        } else {
          /* no proof either way: keep the marker and the draft, and make the member choose */
          const same = owSame(d, pp.b) || (!d && !pp.b);
          setUnr(pp.k === "c" && !same ? "changed" : "unsure");
        }
      },
      () => {
        if (my === sq.current && alive.current) {
          setRt(!1);
          setLe(!0);
        }
      },
    );
  };
  l.useEffect(() => {
    alive.current = !0;
    load();
    return () => {
      alive.current = !1;
      sq.current++;
    };
  }, [o, vid, c.vehicle_class, c.is_luxury]);
  l.useEffect(() => {
    open || why || to || lx
      ? owDraftSet(o, vid, { open, to, lx, why })
      : owDraftSet(o, vid, null);
  }, [open, to, lx, why]);
  /* Before a write: the request we show must still be the latest one for this vehicle. */
  const stale = async () => {
    const exp = req && req.status === "pending" && req.id !== "local" ? req : null,
      { d, x } = await fetchRow();
    if (!alive.current) return !0;
    if (x) {
      setEr(
        t(
          e,
          "We could not check your request. Try again.",
          "No pudimos revisar su solicitud. Intente de nuevo.",
        ),
      );
      return !0;
    }
    const fp = d && d.status === "pending" ? d : null;
    if (exp ? !owSame(fp, exp) : !!fp || (req && req.id === "local")) {
      setReq(d ?? null);
      setEr(
        t(
          e,
          "Your request changed. Check it, then try again.",
          "Su solicitud cambió. Revísela e intente de nuevo.",
        ),
      );
      return !0;
    }
    return !1;
  };
  const pending = req && req.status === "pending";
  function openForm() {
    if (pending) {
      setTo(req.to_class || "");
      setLx(!!req.to_luxury);
      setWhy(req.reason || "");
    }
    setOpen(!0);
    setEr(null);
  }
  /* v2 call with a safe fall back: a server without the v2 contract answers "function not found", which proves the write never ran. */
  const call = async (kind, a) => {
    if (OWV2 !== !1) {
      const r =
        kind === "c"
          ? await OWSB.rpc("ride_car_class_request_create_v2", {
              p_op: a.op,
              p_vehicle: vid,
              p_expected_request: a.b ? a.b.id : null,
              p_expected_rev: a.b ? a.b.rev : null,
              p_to: a.to,
              p_luxury: a.lx ? !0 : null,
              p_reason: a.rs,
            })
          : await OWSB.rpc("ride_car_class_request_cancel_v2", {
              p_op: a.op,
              p_vehicle: vid,
              p_expected_request: a.b ? a.b.id : null,
              p_expected_rev: a.b ? a.b.rev : null,
            });
      if (!r.error || owDefinite(r.error)) OWV2 = !0;
      if (!owNoV2(r.error)) return r;
      OWV2 = !1;
    }
    return kind === "c"
      ? await OWSB.rpc("ride_car_class_request_create", { p_to: a.to, p_luxury: a.lx ? !0 : null, p_reason: a.rs })
      : await OWSB.rpc("ride_car_class_request_cancel");
  };
  const owStoreFail = () =>
    t(
      e,
      "We could not save your change on this device, so nothing was sent. Try again.",
      "No pudimos guardar su cambio en este dispositivo, por eso no se envió nada. Intente de nuevo.",
    );
  async function run(kind) {
    if (bzr.current || amb || unr) return;
    const rs = owNorm(why);
    if (kind === "c") {
      if (!to)
        return setEr(t(e, "Pick the type you want.", "Elija el tipo que quiere."));
      if (to === cur && !(lx && !c.is_luxury))
        return setEr(t(e, "That is already your car type.", "Ese ya es el tipo de su carro."));
      if (rs.length < 3)
        return setEr(t(e, "Tell us why in a few words.", "Cuéntenos por qué en pocas palabras."));
    }
    bzr.current = !0;
    setBz(!0);
    setEr(null);
    const base = req && req.status === "pending" && req.id !== "local" ? { id: req.id, rev: req.rev ?? null } : null;
    if (await stale()) {
      bzr.current = !1;
      alive.current && setBz(!1);
      return;
    }
    /* the operation id is stored BEFORE anything is sent, so a lost reply can always be recovered by receipt */
    const mk = kind === "c" ? { k: "c", op: owUuid(), to, lx: !!(lx && !c.is_luxury), rs, b: base } : { k: "x", op: owUuid(), b: base };
    if (!owPmSetV(o, vid, mk)) {
      alive.current && setEr(owStoreFail());
      bzr.current = !1;
      alive.current && setBz(!1);
      return;
    }
    pnd.current = mk;
    let done = !1,
      conflict = null,
      ambiguous = !1;
    try {
      const { data: out, error: x } = await call(kind, mk);
      if (x) throw x;
      if (out && out.state === "conflict") conflict = out;
      else done = !0;
    } catch (x0) {
      if (owDefinite(x0)) owClearMark();
      else ambiguous = !0;
      alive.current &&
        setEr(
          kind === "c"
            ? t(e, "That did not send. Check below, then try again.", "No se envió. Revise abajo e intente de nuevo.")
            : t(e, "That did not cancel. Check below, then try again.", "No se canceló. Revise abajo e intente de nuevo."),
        );
    }
    if (ambiguous && alive.current) setAmb(!0);
    if (conflict) {
      owClearMark();
      if (alive.current) {
        setReq(conflict.current ?? null);
        setEr(
          conflict.why === "vehicle_changed"
            ? t(e, "Your car changed. Check it, then try again.", "Su carro cambió. Revíselo e intente de nuevo.")
            : msgChanged(),
        );
      }
    }
    if (done) {
      owClearMark();
      if (kind === "c") {
        owDraftSet(o, vid, null);
        alive.current &&
          setReq({ id: "local", to_class: to, to_luxury: lx && !c.is_luxury, status: "pending", reason: rs });
        if (alive.current) {
          setUnc(!0);
          owCloseForm();
        }
      } else if (alive.current) {
        setReq((p) => (p ? { ...p, status: "cancelled" } : p));
        setUnc(!0);
      }
    }
    bzr.current = !1;
    if (!alive.current) return;
    setBz(!1);
    load();
  }
  const send = () => run("c");
  const cancel = () => run("x");
  /* explicit recovery choices for an operation nobody can prove */
  function keepMine() {
    const pp = pnd.current;
    owClearMark();
    setUnr(null);
    setEr(null);
    if (pp && pp.k === "c") {
      !to && pp.to && setTo(pp.to);
      !why && pp.rs && setWhy(pp.rs);
      setLx((v) => v || !!pp.lx);
      setOpen(!0);
    }
  }
  function useSaved() {
    const pp = pnd.current;
    owClearMark();
    setUnr(null);
    setEr(null);
    if (!pp || pp.k === "c") owCloseForm();
  }
  const nm = (k) => owCN(e, k),
    retry = a.jsx("button", {
      type: "button",
      "data-ow": "ride-car-class-retry",
      disabled: rt,
      onClick: () => {
        load();
      },
      className: "font-bold underline disabled:opacity-50",
      children: rt
        ? t(e, "Checking…", "Revisando…")
        : t(e, "Try again", "Intentar de nuevo"),
    });
  return a.jsxs(inline ? "div" : "section", {
    className: inline ? "mt-2" : "card mt-3 !p-4",
    "data-ow": "ride-car-class-request",
    children: [
      inline
        ? null
        : a.jsx("h2", {
            className: "text-[15px] font-extrabold",
            children: t(e, "Car type change", "Cambio de tipo de carro"),
          }),
      inline
        ? null
        : a.jsx("p", {
            className: "mt-1 text-[13px] leading-snug opacity-70",
            children: t(
              e,
              "Your car type is set from your car. If it is wrong, ask One World to change it. It changes only when we approve.",
              "El tipo de su carro se asigna según su carro. Si está mal, pida a One World que lo cambie. Cambia solo cuando lo aprobamos.",
            ),
          }),
      req === void 0 && !le
        ? a.jsx("div", { className: "card ow-shimmer mt-3 h-12" })
        : null,
      le && req === void 0
        ? a.jsxs("p", {
            className: "mt-3 text-[13px] opacity-70",
            children: [
              t(
                e,
                "We could not load your requests. ",
                "No pudimos cargar sus solicitudes. ",
              ),
              retry,
            ],
          })
        : null,
      le && req !== void 0 && unc
        ? a.jsxs("p", {
            "data-ow": "ride-car-class-unconfirmed",
            role: "status",
            className: "mt-3 text-[13px] opacity-70",
            children: [
              t(
                e,
                "Saved. We could not confirm it yet. ",
                "Guardado. Aún no pudimos confirmarlo. ",
              ),
              retry,
            ],
          })
        : null,
      le && req !== void 0 && !unc
        ? a.jsxs("p", {
            role: "status",
            className: "mt-3 text-[13px] opacity-70",
            children: [
              t(
                e,
                "We could not refresh this. ",
                "No pudimos actualizar esto. ",
              ),
              retry,
            ],
          })
        : null,
      unr && req !== void 0
        ? a.jsxs("div", {
            className: "ow-edge mt-3 rounded-2xl border-2 p-3",
            "data-ow": "ride-car-class-unresolved",
            role: "status",
            children: [
              a.jsx("p", {
                className: "text-[14px] font-bold",
                children:
                  unr === "changed"
                    ? t(e, "This request was changed by another edit.", "Esta solicitud fue cambiada por otra edición.")
                    : t(e, "We could not confirm your last change.", "No pudimos confirmar su último cambio."),
              }),
              a.jsx("p", {
                className: "mt-0.5 text-[13px] opacity-75",
                children:
                  unr === "changed"
                    ? t(e, "Your text is still here. Choose what to do.", "Su texto sigue aquí. Elija qué hacer.")
                    : t(e, "It may not have been saved. Your text is still here.", "Puede que no se haya guardado. Su texto sigue aquí."),
              }),
              a.jsxs("div", {
                className: "mt-2 flex flex-wrap gap-2",
                children: [
                  a.jsx("button", {
                    type: "button",
                    "data-ow": "ride-car-class-recheck",
                    disabled: rt,
                    onClick: () => {
                      load();
                    },
                    className: "btn-ghost h-10 flex-1 text-[13.5px] disabled:opacity-50",
                    children: rt ? t(e, "Checking…", "Revisando…") : t(e, "Check again", "Revisar de nuevo"),
                  }),
                  pnd.current && pnd.current.k === "c"
                    ? a.jsx("button", {
                        type: "button",
                        "data-ow": "ride-car-class-keep",
                        onClick: keepMine,
                        className: "btn-ghost h-10 flex-1 text-[13.5px]",
                        children: t(e, "Keep my text", "Conservar mi texto"),
                      })
                    : null,
                  a.jsx("button", {
                    type: "button",
                    "data-ow": "ride-car-class-usesaved",
                    onClick: useSaved,
                    className: "btn-ghost h-10 flex-1 text-[13.5px]",
                    children:
                      pnd.current && pnd.current.k === "c"
                        ? t(e, "Use saved version", "Usar la versión guardada")
                        : t(e, "Close", "Cerrar"),
                  }),
                ],
              }),
            ],
          })
        : null,
      pending
        ? a.jsxs("div", {
            className: "ow-edge mt-3 rounded-2xl border-2 p-3",
            "data-ow": "ride-car-class-pending",
            children: [
              a.jsx("p", {
                className: "text-[14px] font-bold",
                children: t(
                  e,
                  "Waiting for One World",
                  "Esperando a One World",
                ),
              }),
              a.jsx("p", {
                className: "mt-0.5 text-[13px] opacity-75",
                children:
                  t(e, "You asked for ", "Usted pidió ") +
                  nm(req.to_class) +
                  (req.to_luxury ? t(e, " + Luxury", " + Lujo") : "") +
                  ". " +
                  t(
                    e,
                    "We will tell you when we answer.",
                    "Le avisaremos cuando respondamos.",
                  ),
              }),
              a.jsxs("div", {
                className: "mt-2 flex gap-2",
                children: [
                  a.jsx("button", {
                    type: "button",
                    "data-ow": "ride-car-class-replace",
                    disabled: bz || open || !!unr,
                    onClick: openForm,
                    className:
                      "btn-ghost h-10 flex-1 text-[13.5px] disabled:opacity-50",
                    children: t(e, "Replace request", "Cambiar solicitud"),
                  }),
                  a.jsx("button", {
                    type: "button",
                    disabled: bz || !!unr,
                    onClick: cancel,
                    className:
                      "btn-ghost h-10 flex-1 text-[13.5px] disabled:opacity-50",
                    children: t(e, "Cancel request", "Cancelar solicitud"),
                  }),
                ],
              }),
            ],
          })
        : null,
      !pending && req && req.status !== "cancelled" && !open
        ? a.jsx("p", {
            "data-ow": "ride-car-class-last",
            className: "mt-3 text-[13px] opacity-75",
            children:
              req.status === "approved"
                ? t(
                    e,
                    "Your last request was approved.",
                    "Su última solicitud fue aprobada.",
                  )
                : t(
                    e,
                    "Your last request was not approved.",
                    "Su última solicitud no fue aprobada.",
                  ) + (req.decision_note ? " " + req.decision_note : ""),
          })
        : null,
      !pending && req !== void 0 && !open
        ? a.jsx("button", {
            type: "button",
            onClick: openForm,
            "data-ow": "ride-car-class-open",
            className: "ow-tap mt-1 block min-h-[44px] max-w-full overflow-x-auto whitespace-nowrap text-left text-[13px] font-bold text-teal-deep underline underline-offset-4 [scrollbar-width:none] dark:text-teal",
            children: t(
              e,
              "Is this wrong? Request a different type",
              "\u00bfEst\u00e1 mal? Pida otro tipo",
            ),
          })
        : null,
      req !== void 0 && open
        ? a.jsxs("div", {
            className: "mt-3 space-y-3",
            "data-ow": "ride-car-class-form",
            children: [
              a.jsx("div", {
                className: "space-y-2",
                role: "radiogroup",
                "aria-label": t(
                  e,
                  "Car type you want",
                  "Tipo de carro que quiere",
                ),
                children: OWCLS.map((k) => {
                  const on = to === k;
                  return a.jsxs(
                    "div",
                    {
                      className: `rounded-2xl border-2 ${on ? "border-teal bg-teal/10" : "ow-edge border"}`,
                      children: [
                        a.jsxs("button", {
                          type: "button",
                          role: "radio",
                          "aria-checked": on,
                          onClick: () => {
                            setTo(k);
                            setEr(null);
                          },
                          className:
                            "ow-tap block w-full px-3 py-2.5 text-left text-[14px] font-bold",
                          children: [
                            nm(k),
                            k === cur
                              ? a.jsx("span", {
                                  className:
                                    "ml-2 text-[12px] font-semibold opacity-60",
                                  children: t(e, "(now)", "(ahora)"),
                                })
                              : null,
                          ],
                        }),
                        on
                          ? a.jsx("p", {
                              className:
                                "px-3 pb-3 text-[13px] leading-snug opacity-75",
                              children: owCI(e, k),
                            })
                          : null,
                      ],
                    },
                    k,
                  );
                }),
              }),
              c.is_luxury
                ? null
                : a.jsxs("label", {
                    className:
                      "flex items-center gap-2 text-[14px] font-semibold",
                    children: [
                      a.jsx("input", {
                        type: "checkbox",
                        checked: lx,
                        onChange: (ev) => {
                          setLx(ev.target.checked);
                          setEr(null);
                        },
                      }),
                      t(e, "Also ask for Luxury", "Pedir también Lujo"),
                    ],
                  }),
              a.jsxs("div", {
                children: [
                  a.jsx("label", {
                    htmlFor: "ride-req-why",
                    className:
                      "mb-1.5 block text-[14px] font-semibold opacity-70",
                    children: t(
                      e,
                      "Why? (a few words)",
                      "¿Por qué? (pocas palabras)",
                    ),
                  }),
                  a.jsx("textarea", {
                    id: "ride-req-why",
                    className: "input min-h-[72px] w-full py-2 text-base",
                    maxLength: 500,
                    value: why,
                    onChange: (ev) => {
                      setWhy(ev.target.value);
                      setEr(null);
                    },
                  }),
                  a.jsx("p", {
                    className: "mt-1 text-right text-[12px] opacity-50",
                    children: why.length + "/500",
                  }),
                ],
              }),
              er
                ? a.jsx("p", {
                    role: "alert",
                    className:
                      "text-sm font-bold text-rose-600 dark:text-rose-300",
                    children: er,
                  })
                : null,
              a.jsxs("div", {
                className: "flex gap-2",
                children: [
                  a.jsx("button", {
                    type: "button",
                    disabled: bz,
                    onClick: () => {
                      setOpen(!1);
                      setEr(null);
                    },
                    className: "btn-ghost h-10 flex-1 text-[13.5px]",
                    children: t(e, "Close", "Cerrar"),
                  }),
                  a.jsx("button", {
                    type: "button",
                    "aria-busy": bz,
                    disabled: bz || !!unr,
                    onClick: send,
                    className:
                      "btn-primary h-10 flex-[2] text-[13.5px] disabled:opacity-50",
                    children: bz
                      ? t(e, "Sending…", "Enviando…")
                      : pending
                        ? t(e, "Replace request", "Cambiar solicitud")
                        : t(e, "Send request", "Enviar solicitud"),
                  }),
                ],
              }),
            ],
          })
        : null,
      !open && er
        ? a.jsx("p", {
            role: "alert",
            className:
              "mt-2 text-sm font-bold text-rose-600 dark:text-rose-300",
            children: er,
          })
        : null,
    ],
  });
}
const C = {
    year: "",
    make: "",
    model: "",
    colour: "",
    plate: "",
    serviceType: "private",
    operationCard: "",
    vehicleClass: "",
    luxury: !1,
    clsTouched: !1,
  },
  T = "ow-ride-car-draft",
  S = () => {
    try {
      const e = sessionStorage.getItem(T);
      return e
        ? {
            ...C,
            ...JSON.parse(e),
            serviceType: "private",
            operationCard: "",
            vehicleClass: "",
            luxury: !1,
            clsTouched: !1,
          }
        : null;
    } catch {
      return null;
    }
  },
  I = (e) => {
    try {
      e
        ? sessionStorage.setItem(T, JSON.stringify(e))
        : sessionStorage.removeItem(T);
    } catch {}
  },
  k = (e) => ({
    year: String(e.year),
    make: e.make,
    model: e.model,
    colour: e.colour,
    plate: e.plate,
    serviceType: "private",
    operationCard: "",
    vehicleClass: e.vehicle_class ?? e.suggested_class ?? "",
    luxury: !!e.is_luxury,
    clsTouched: !!e.vehicle_class,
  });
function owMissingFn(er) {
  const m = String((er && (er.message || "")) || "").toLowerCase(),
    c = String((er && er.code) || "");
  return (
    c === "PGRST202" ||
    c === "42883" ||
    c === "42P01" ||
    m.includes("could not find the function") ||
    (m.includes("function") && m.includes("does not exist"))
  );
}
/* ret1: "you are signed out" is never "this car is not listed". */
function owAuthErr(x) {
  const c = String((x && x.code) || ""),
    m = String((x && x.message) || "").toLowerCase();
  return (
    c === "28000" || c === "42501" || c === "PGRST301" || c === "PGRST302" || c === "PGRST303" || c === "401" ||
    (x && x.status === 401) ||
    m.includes("not authenticated") || m.includes("jwt") || m.includes("permission denied for function")
  );
}
function owPickLoad(kind, mk, yr, q) {
  if (kind === "model" && !mk) return Promise.resolve({ items: [] });
  const call =
    kind === "make"
      ? OWSB.rpc("ride_car_make_search", { p_q: q, p_limit: 300 })
      : OWSB.rpc("ride_car_model_search", {
          p_make: mk,
          p_q: q,
          p_year: yr || null,
          p_limit: 300,
        });
  /* car1: no answer in 12 seconds counts as a failed load. */
  let tmo = 0;
  const lim = new Promise((_, no) => {
    tmo = setTimeout(() => no(new Error("timeout")), 12e3);
  });
  return Promise.race([Promise.resolve(call), lim]).finally(() => clearTimeout(tmo)).then(({ data: d, error: er }) => {
    if (er) {
      if (owAuthErr(er)) throw Object.assign(new Error("auth"), { owAuth: !0 });
      if (owMissingFn(er)) return { missing: !0, items: [] };
      throw er;
    }
    return {
      items: (Array.isArray(d) ? d : [])
        .map((x) =>
          kind === "make"
            ? { label: String(x.make), norm: owNrm(x.make_norm || x.make) }
            : { label: String(x.model), norm: owNrm(x.model_norm || x.model) },
        )
        .filter((x) => x.label),
    };
  });
}
function owSq(s) {
  return owNrm(s).replace(/ /g, "");
}
async function owExact(kind, mk, text, yr) {
  try {
    const r = await owPickLoad(kind, mk, yr, text);
    if (r.missing) return { err: !0, missing: !0 };
    const k = owSq(text),
      h = r.items.find((x) => owSq(x.label) === k || owSq(x.norm) === k);
    return h ? { ok: !0, label: h.label, norm: h.norm } : { ok: !1 };
  } catch (x) {
    return { err: !0, auth: !!(x && x.owAuth) };
  }
}
/* The one way back in from this page: sign in, then return here. Nothing typed is lost (the draft is kept). */
const OWSI = "/signin?next=" + encodeURIComponent("/rides/vehicle/");
function OwSignedOut({ e }) {
  const app = (() => {
      try {
        return window.owIdReturn ? window.owIdReturn.appLink("/rides/vehicle/") : null;
      } catch {
        return null;
      }
    })(),
    first = !!app && (() => { try { return window.owIdReturn.fromCheck(); } catch { return !1; } })(),
    P = "btn-primary flex min-h-[48px] w-full items-center justify-center text-center text-[15px]",
    G = "btn-ghost flex min-h-[48px] w-full items-center justify-center text-center text-[15px]";
  const appBtn = app ? a.jsx("a", { href: app, "data-ow": "ride-open-app", className: first ? P : G, children: t(e, "Open the One World app", "Abrir la app One World") }, "app") : null,
    si = a.jsx(LK, { to: OWSI, "data-ow": "ride-signin", className: first ? G : P, children: t(e, "Sign in", "Ingresar") }, "si"),
    up = a.jsx(LK, { to: "/join?next=" + encodeURIComponent("/rides/vehicle/"), "data-ow": "ride-join", className: G, children: t(e, "Create account", "Crear cuenta") }, "up");
  return a.jsxs("section", {
    "data-ow": "ride-signed-out",
    className: "card mt-4 !p-5",
    children: [
      a.jsx("h2", { className: "text-[19px] font-extrabold leading-tight", children: t(e, "Sign in to continue", "Ingrese para continuar") }),
      a.jsx("p", { className: "mt-1 text-[14px] leading-snug opacity-75", children: t(e, "Then you come right back to your driver setup.", "Luego vuelve directo a su configuración de conductor.") }),
      a.jsx("div", { className: "mt-4 space-y-2.5", children: first ? [appBtn, si, up] : [si, up, appBtn] }),
    ],
  });
}
function OwPick({
  e,
  id,
  label,
  value,
  placeholder,
  disabled,
  accepted,
  unlisted,
  kindKey,
  loadFn,
  onText,
  onPick,
  onNot,
  needMsg,
}) {
  const [open, setOpen] = l.useState(!1),
    [ld, setLd] = l.useState({ k: "", items: [], st: "idle" }),
    [ac, setAc] = l.useState({ k: "", i: -1 }),
    sq = l.useRef(0),
    tm = l.useRef(0),
    ca = l.useRef(new Map()),
    lk = l.useRef({ t: 0, id: "" }),
    curR = l.useRef(""),
    ref = l.useRef(null),
    lid = id + "-list",
    q = String(value || "").trim(),
    nq = owSq(q),
    cur = kindKey + "|" + nq;
  curR.current = cur;
  const fresh = ld.k === cur,
    st = fresh ? ld.st : "load",
    items = fresh && ld.st === "ok" ? ld.items : [],
    act0 = ac.k === cur ? ac.i : -1,
    setAct = (i) => setAc({ k: cur, i });
  const run = (qq, imm) => {
    clearTimeout(tm.current);
    const my = ++sq.current,
      key = kindKey + "|" + owSq(String(qq || "").trim()),
      hit = ca.current.get(key);
    if (hit) {
      setLd({ k: key, items: hit, st: "ok" });
      return;
    }
    tm.current = setTimeout(
      () => {
        loadFn(qq).then(
          (res) => {
            if (my !== sq.current) return;
            if (res.missing) {
              setLd({ k: key, items: [], st: "missing" });
              return;
            }
            ca.current.set(key, res.items);
            setLd({ k: key, items: res.items, st: "ok" });
          },
          (x) => {
            if (my === sq.current) setLd({ k: key, items: [], st: x && x.owAuth ? "auth" : "err" });
          },
        );
      },
      imm ? 0 : 160,
    );
  };
  l.useEffect(() => {
    sq.current++;
    clearTimeout(tm.current);
    if (open && !disabled) run(value, !0);
  }, [kindKey]);
  l.useEffect(
    () => () => {
      sq.current++;
      clearTimeout(tm.current);
    },
    [],
  );
  const exact =
      st === "ok"
        ? items.find((x) => owSq(x.label) === nq || owSq(x.norm) === nq)
        : null,
    opts = items
      .map((x) => ({ k: "o", label: x.label, norm: x.norm, key: cur }))
      .concat(
        q && !exact && st === "ok" && (kindKey !== "make" || !items.some((x) => owSq(x.label).startsWith(nq) || owSq(x.norm).startsWith(nq)))
          ? [{ k: "n", key: cur }]
          : [],
      ),
    act = act0 >= 0 && act0 < opts.length ? act0 : -1;
  const pick = (o) => {
    if (o.key !== curR.current) return;
    const n = Date.now(),
      pid = o.key + "|" + (o.k === "n" ? "n" : o.norm);
    if (n - lk.current.t < 350 && lk.current.id === pid) return;
    lk.current = { t: n, id: pid };
    sq.current++;
    clearTimeout(tm.current);
    setOpen(!1);
    setAc({ k: "", i: -1 });
    if (o.k === "n") onNot(q);
    else onPick(o);
  };
  l.useEffect(() => {
    if (!open || act < 0) return;
    const L = document.getElementById(lid),
      el = document.getElementById(id + "-o" + act);
    if (!L || !el) return;
    if (el.offsetTop < L.scrollTop) L.scrollTop = el.offsetTop;
    else if (el.offsetTop + el.offsetHeight > L.scrollTop + L.clientHeight)
      L.scrollTop = el.offsetTop + el.offsetHeight - L.clientHeight;
  }, [act, open, cur, opts.length]);
  const onKey = (ev) => {
    const k = ev.key;
    if (k === "ArrowDown" || k === "ArrowUp") {
      ev.preventDefault();
      if (!open) {
        setOpen(!0);
        run(value, !0);
        return;
      }
      if (!opts.length) return;
      setAct(
        k === "ArrowDown"
          ? (act + 1) % opts.length
          : act <= 0
            ? opts.length - 1
            : act - 1,
      );
    } else if (k === "Enter") {
      if (open) {
        ev.preventDefault();
        if (act >= 0 && opts[act]) pick(opts[act]);
        else if (exact)
          pick({ k: "o", label: exact.label, norm: exact.norm, key: cur });
      } else if (!accepted && q) ev.preventDefault();
    } else if (k === "Escape" && open) {
      ev.preventDefault();
      ev.stopPropagation();
      setOpen(!1);
      setAc({ k: "", i: -1 });
    } else if (k === "Home" && open && opts.length) {
      ev.preventDefault();
      setAct(0);
    } else if (k === "End" && open && opts.length) {
      ev.preventDefault();
      setAct(opts.length - 1);
    }
  };
  const need = !!q && !accepted && !open,
    sr =
      st === "load"
        ? t(e, "Loading suggestions", "Cargando sugerencias")
        : st === "ok"
          ? items.length
            ? items.length +
              t(
                e,
                " suggestions. Use the up and down arrows.",
                items.length === 1
                  ? " sugerencia. Use las flechas arriba y abajo."
                  : " sugerencias. Use las flechas arriba y abajo.",
              )
            : t(
                e,
                "No match. You can choose Not listed.",
                "Sin coincidencias. Puede elegir No aparece.",
              )
          : "";
  const ln = { borderColor: "var(--control-line,rgba(11,15,26,.35))" },
    rowBase = {
      display: "flex",
      alignItems: "center",
      minHeight: 44,
      padding: "8px 14px",
      cursor: "pointer",
      overflowWrap: "anywhere",
      fontSize: 16,
      textAlign: "left",
      width: "100%",
      background: "transparent",
      border: 0,
      color: "inherit",
    };
  return a.jsxs("div", {
    className: "min-w-0",
    "data-ow": "ride-pick-" + id,
    children: [
      a.jsx("label", {
        htmlFor: id,
        className: "mb-1.5 block text-[14px] font-semibold opacity-70",
        children: label,
      }),
      a.jsxs("div", {
        style: { position: "relative" },
        children: [
          a.jsx("input", {
            ref: ref,
            id: id,
            className: "input w-full text-base",
            value: value,
            disabled: !!disabled,
            placeholder: placeholder,
            maxLength: 40,
            autoComplete: "off",
            autoCorrect: "off",
            autoCapitalize: "words",
            spellCheck: !1,
            role: "combobox",
            "aria-autocomplete": "list",
            "aria-expanded": open,
            "aria-controls": lid,
            "aria-activedescendant":
              open && act >= 0 ? id + "-o" + act : void 0,
            "aria-invalid": need ? !0 : void 0,
            "aria-describedby": id + "-msg",
            onChange: (ev) => {
              onText(ev.target.value);
              setOpen(!0);
              setAc({ k: "", i: -1 });
              run(ev.target.value, !1);
            },
            onFocus: () => {
              if (disabled) return;
              setOpen(!0);
              run(value, !0);
            },
            onClick: () => {
              if (disabled || open) return;
              setOpen(!0);
              run(value, !0);
            },
            onBlur: () => {
              setOpen(!1);
              setAc({ k: "", i: -1 });
              if (!accepted && exact && fresh)
                onPick({
                  k: "o",
                  label: exact.label,
                  norm: exact.norm,
                  key: cur,
                });
            },
            onKeyDown: onKey,
          }),
          open && !disabled
            ? a.jsxs("div", {
                id: lid,
                role: "listbox",
                "aria-label": label,
                "data-ow": "ride-pick-list",
                style: {
                  position: "absolute",
                  left: 0,
                  right: 0,
                  top: "100%",
                  marginTop: 4,
                  zIndex: 40,
                  maxHeight: 248,
                  overflowY: "auto",
                  overscrollBehavior: "contain",
                  borderRadius: 12,
                  border: "1px solid",
                  ...ln,
                  background: "var(--ow-surface-2,#fff)",
                  color: "var(--ow-text,#0B0F1A)",
                  boxShadow: "0 12px 32px rgba(0,0,0,.28)",
                },
                children: [
                  st === "load" && !opts.length
                    ? a.jsx("div", {
                        style: {
                          padding: "12px 14px",
                          opacity: 0.7,
                          fontSize: 14,
                        },
                        children: t(e, "Loading…", "Cargando…"),
                      })
                    : null,
                  st === "err"
                    ? a.jsxs("div", {
                        style: {
                          padding: "10px 14px",
                          fontSize: 13.5,
                          opacity: 0.85,
                        },
                        children: [
                          t(
                            e,
                            "Could not load the list. What you typed is kept. ",
                            "No se pudo cargar la lista. Lo que escribió se conserva. ",
                          ),
                          a.jsx("button", {
                            type: "button",
                            onMouseDown: (ev) => ev.preventDefault(),
                            onClick: () => run(value, !0),
                            style: {
                              textDecoration: "underline",
                              fontWeight: 700,
                              background: "transparent",
                              border: 0,
                              color: "inherit",
                              padding: "6px 0",
                            },
                            children: t(e, "Try again", "Reintentar"),
                          }),
                        ],
                      })
                    : null,
                  st === "auth"
                    ? a.jsxs("div", {
                        "data-ow": "ride-pick-auth",
                        style: { padding: "10px 14px", fontSize: 14 },
                        children: [
                          t(e, "Your sign-in ended. What you typed is kept. ", "Su sesión terminó. Lo que escribió se conserva. "),
                          a.jsx("a", {
                            href: OWSI,
                            onMouseDown: (ev) => ev.preventDefault(),
                            style: { textDecoration: "underline", fontWeight: 700, color: "inherit", padding: "6px 0", display: "inline-block" },
                            children: t(e, "Sign in", "Ingresar"),
                          }),
                        ],
                      })
                    : null,
                  st === "missing"
                    ? a.jsx("div", {
                        style: {
                          padding: "10px 14px",
                          fontSize: 13.5,
                          opacity: 0.85,
                        },
                        children: [
                          t(
                            e,
                            "The list is not available right now. What you typed is kept. ",
                            "La lista no está disponible ahora. Lo que escribió se conserva. ",
                          ),
                          a.jsx("button", {
                            type: "button",
                            onMouseDown: (ev) => ev.preventDefault(),
                            onClick: () => run(value, !0),
                            style: { textDecoration: "underline", fontWeight: 700, background: "transparent", border: 0, color: "inherit", padding: "6px 0" },
                            children: t(e, "Try again", "Reintentar"),
                          }, "r"),
                        ],
                      })
                    : null,
                  opts.map((o, i) =>
                    a.jsx("div", {
                      key: o.k === "n" ? "nl" : o.norm + i,
                      id: id + "-o" + i,
                      role: "option",
                      "aria-selected": i === act,
                      onMouseDown: (ev) => ev.preventDefault(),
                      onClick: () => pick(o),
                      onMouseEnter: () => setAct(i),
                      style: {
                        ...rowBase,
                        borderLeft:
                          i === act
                            ? "3px solid #14b8a6"
                            : "3px solid transparent",
                        background:
                          i === act
                            ? "color-mix(in srgb, currentColor 12%, transparent)"
                            : "transparent",
                        ...(o.k === "n"
                          ? {
                              borderTop: "1px solid",
                              ...ln,
                              fontWeight: 700,
                              flexDirection: "column",
                              alignItems: "flex-start",
                              justifyContent: "center",
                            }
                          : {}),
                      },
                      children:
                        o.k === "n"
                          ? [
                              a.jsx("span", {
                                key: "a",
                                children: t(
                                  e,
                                  "Not listed - ask admin",
                                  "No aparece - preguntar al administrador",
                                ),
                              }),
                              a.jsx("span", {
                                key: "b",
                                style: {
                                  fontWeight: 400,
                                  fontSize: 12.5,
                                  opacity: 0.7,
                                },
                                children: t(
                                  e,
                                  'We will check "' +
                                    q +
                                    '" before it is approved.',
                                  'Revisaremos "' + q + '" antes de aprobarlo.',
                                ),
                              }),
                            ]
                          : o.label,
                    }),
                  ),
                ],
              })
            : null,
        ],
      }),
      a.jsx("span", {
        "aria-live": "polite",
        style: {
          position: "absolute",
          width: 1,
          height: 1,
          overflow: "hidden",
          clip: "rect(0 0 0 0)",
          whiteSpace: "nowrap",
        },
        children: open ? sr : "",
      }),
      a.jsx("p", {
        id: id + "-msg",
        "data-ow": "ride-pick-msg",
        className: "mt-1 text-[12.5px] leading-snug",
        style: need ? { color: "#e11d48", fontWeight: 600 } : { opacity: 0.65 },
        children:
          accepted && unlisted
            ? t(
                e,
                "Not listed. We will check it before it is approved.",
                "No aparece. Lo revisaremos antes de aprobarlo.",
              )
            : need
              ? st === "auth"
                ? t(e, "Sign in again to pick from the list.", "Ingrese de nuevo para elegir de la lista.")
                : st === "err" || st === "missing"
                  ? t(e, "The list did not load. Tap the box to try again.", "La lista no cargó. Toque la casilla para intentar de nuevo.")
                  : needMsg
              : disabled
                ? ""
                : "\u00a0",
      }),
    ],
  });
}
const owK = (x) => k(x), owTyN = (e, x) => CN(t(e, 0, 1) === 1 ? "es" : "en", x.vehicle_class || x.confirmed_class, !!x.is_luxury);
const OWNM = (c) =>
  [c && c.year, c && c.make, c && c.model].filter(Boolean).join(" ");
const OWPH = "ow-ride-car-photos-v2:";
function owPhGet(id, w) {
  try {
    const x = JSON.parse(localStorage.getItem(OWPH + id) || "null"),
      v = x && x[w];
    return Array.isArray(v)
      ? v.map((q) => (typeof q === "string" ? q : "")).slice(0, 5)
      : [];
  } catch {
    return [];
  }
}
function owPhSet(id, o, i) {
  try {
    o.some(Boolean) || i.some(Boolean)
      ? localStorage.setItem(OWPH + id, JSON.stringify({ o: o, i: i }))
      : localStorage.removeItem(OWPH + id);
  } catch {}
}
/* vehicle-bound controls while the Save is unresolved: inert, and any change/click/drop that arrives late (an already-open chooser) is stopped */
function OwHoldBox({ locked, children }) {
  const blk = (ev) => {
    if (locked) (ev.stopPropagation(), ev.preventDefault());
  };
  return a.jsx("div", {
    "data-ow": locked ? "ride-hold-locked" : "ride-hold-open",
    inert: locked ? "" : void 0,
    "aria-disabled": locked ? "true" : void 0,
    style: locked ? { opacity: 0.5 } : void 0,
    onChangeCapture: blk,
    onInputCapture: blk,
    onClickCapture: blk,
    onSubmitCapture: blk,
    onDropCapture: blk,
    onPasteCapture: blk,
    children: children,
  });
}
/* Get approved: Step 1 Verify your identity (Driver ID card, gate oneride_receive, currently OFF),
   Step 2 Your car photos, Step 3 Driving history. OWID_ON flips to true when the Driver ID card ships. */
const OWID_ON = !1;
function owIdPreview() {
  try {
    return new URLSearchParams(window.location.search).get("preview") === "driverid";
  } catch (x) {
    return !1;
  }
}
/* flow1 (Lee, 22 Dec 2026 02:46): one page, no step numbers. */
const OWSTEP_CSS =
  '[data-ow="ride-driver-id-slot"]:not(:empty)~[data-ow="ride-driver-id-preview"]{display:none}' +
  '[data-ow="ride-licence-wrap"]:not(:has([data-ow="ride-licence"])){display:none}' +
  '[data-ow="ride-step2-wrap"]:not(:has([data-ow="ride-car-photos"])){display:none}';
/* Get paid: solid button until payout info exists, then a calm status row with Edit. Fails safe to the button. */
function OwPayout({ e }) {
  const [row, setRow] = l.useState(void 0);
  l.useEffect(() => {
    let live = !0;
    try {
      Promise.resolve(OWSB.rpc("my_local_payout"))
        .then((r) => {
          if (!live) return;
          const d = r && r.data;
          setRow(Array.isArray(d) ? d[0] || null : d || null);
        })
        .catch(() => live && setRow(null));
    } catch (x) {
      setRow(null);
    }
    return () => {
      live = !1;
    };
  }, []);
  const to = PP("oneride", "/payout");
  if (row && (row.last4 || row.bank_name || row.kind)) {
    const nm = row.kind === "nequi" ? "Nequi" : row.bank_name || t(e, "Bank account", "Cuenta bancaria");
    return a.jsxs("div", {
      className: "card mt-3 flex items-center gap-3 !p-3",
      "data-ow": "ride-payout-prompt",
      "data-state": "set",
      children: [
        a.jsx("span", { className: "grid h-7 w-7 shrink-0 place-items-center rounded-full border-2 border-teal text-[14px] font-extrabold", "aria-hidden": "true", children: "\u2713" }),
        a.jsxs("div", {
          className: "min-w-0 flex-1",
          children: [
            a.jsx("p", { className: "text-[14px] font-extrabold leading-tight", children: t(e, "Payout ready", "Cobro listo") }),
            a.jsx("p", { className: "truncate text-[12px] opacity-70", children: nm + (row.last4 ? " \u2022\u2022\u2022\u2022 " + row.last4 : "") }),
          ],
        }),
        a.jsx(LK, { to: to, "data-ow": "ride-payout-edit", className: "ow-tap ow-edge text-[13px] font-bold underline", children: t(e, "Edit", "Editar") }),
      ],
    });
  }
  return a.jsxs("div", {
    className: "mt-7 flex flex-col items-center",
    "data-ow": "ride-payout-prompt",
    "data-state": row === void 0 ? "loading" : "missing",
    children: [
      a.jsx(LK, {
        to: to,
        "data-ow": "ride-payout-button",
        className: "ow-tap ow-edge card flex min-h-[48px] w-full items-center justify-center rounded-2xl border text-center text-[15px] font-bold",
        children: t(e, "Add bank info", "Agregar cuenta bancaria"),
      }),
      a.jsx("p", { className: "mt-1.5 text-center text-[12px] leading-snug opacity-70", children: t(e, "Or Nequi. You cannot be paid until this is set.", "O Nequi. No podrá cobrar hasta configurarlo.") }),
    ],
  });
}
/* steps1 (21 Dec 2026): the three approval steps show at the top of Driver profile setup for everyone,
   guest and no-car included. Lee's fixed order: 1 identity (always first, always visible), 2 car details
   and photos, 3 driving history. This header only READS state and scrolls; each step's own card below is
   still the one place the step is done. Unknown state shows a neutral dot, never a guessed "Done". */
function owStepsGo(sels) {
  try {
    for (const q of sels) {
      const x = document.querySelector(q);
      if (x && x.offsetParent !== null) {
        x.scrollIntoView({ behavior: "smooth", block: "start" });
        return !0;
      }
    }
  } catch (x) {}
  return !1;
}
const OWST_OPEN = new Set(["checking", "pending_review", "needs_review", "pending", "submitted", "approved"]);
function OwStepsTop({ e, o, c, ask }) {
  const [idS, setIdS] = l.useState(void 0),
    [hs, setHs] = l.useState(void 0),
    [ck, setCk] = l.useState(void 0),
    [bgc, setBgc] = l.useState(void 0),
    [lic, setLic] = l.useState(void 0),
    [idL, setIdL] = l.useState(null),
    [hk, setHk] = l.useState(0);
  l.useEffect(() => {
    const f = () => setHk((x) => x + 1),
      g = (x) => setIdL(x.detail || null);
    window.addEventListener("ow:id-state", g);
    window.addEventListener("ow:applied", f);
    window.addEventListener("ow:hist-decl", f);
    window.addEventListener("ow:bg-consent", f);
    window.addEventListener("ow:licence", f);
    return () => {
      window.removeEventListener("ow:id-state", g);
      window.removeEventListener("ow:applied", f);
      window.removeEventListener("ow:hist-decl", f);
      window.removeEventListener("ow:bg-consent", f);
      window.removeEventListener("ow:licence", f);
    };
  }, []);
  l.useEffect(() => {
    if (!o) {
      setIdS(null);
      setHs(null);
      return;
    }
    let on = !0;
    hk || (setIdS(void 0), setHs(void 0));
    OWLRD().then((r) => on && setLic(r));
    /* a consent is not a result: only a decided background check counts as complete */
    Promise.resolve(OWSB.from("ride_driver_background_checks").select("status").eq("driver_id", o).maybeSingle())
      .then((r) => on && owSS("bgr", !!(r && !r.error && r.data && r.data.status === "approved")))
      .catch(() => {});
    Promise.resolve(OWSB.rpc("ride_bg_consent_my"))
      .then((r) => on && setBgc(OWBGS(r)))
      .catch(() => on && setBgc("unk"));
    Promise.resolve(OWSB.rpc("my_identity_status"))
      .then((r) => {
        if (!on) return;
        if (!r || r.error) return setIdS("err");
        const d = r.data;
        setIdS((Array.isArray(d) ? d[0] : d) ?? null);
      })
      .catch(() => on && setIdS("err"));
    Promise.all([
      Promise.resolve(OWSB.from("ride_driver_platforms").select("platform").eq("driver_id", o).eq("status", "verified")),
      Promise.resolve(OWSB.from("ride_platform_proofs").select("status").eq("driver_id", o).order("created_at", { ascending: !1 }).limit(40)),
      Promise.resolve(OWSB.rpc("ride_bg_my")).catch(() => null),
      Promise.resolve(OWSB.rpc("ride_history_decl_my")).catch(() => null),
    ])
      .then(([p, q, b, h]) => {
        if (!on) return;
        if (!p || p.error || !q || q.error) return setHs("err");
        const bg = b && !b.error && Array.isArray(b.data) ? b.data[0] || null : null;
        const hd = h && !h.error ? (Array.isArray(h.data) ? h.data[0] : h.data) : null;
        setHs({ none: !!(hd && hd.no_history), ok: (p.data || []).length, open: (q.data || []).some((x) => x.status === "checking" || x.status === "pending_review"), bg: bg });
      })
      .catch(() => on && setHs("err"));
    return () => {
      on = !1;
    };
  }, [o, hk]);
  const cid = c && c.id ? c.id : null,
    cv = !!(c && c.verified_at);
  l.useEffect(() => {
    if (!cid || cv) {
      setCk(null);
      return;
    }
    let on = !0;
    hk || setCk(void 0);
    owRdTR(cid)
      .then((r) => on && setCk(r))
      .catch(() => on && setCk("err"));
    return () => {
      on = !1;
    };
  }, [cid, cv, hk]);
  const guest = !o;
  let s1 = "todo";
  if (guest) s1 = "guest";
  else if (idL && idL !== "loading" && idL !== "error") s1 = idL === "verified" ? "done" : idL === "pending" || idL === "held" ? "review" : "todo";
  else if (idS === void 0) s1 = "load";
  else if (idS === "err") s1 = "unk";
  else {
    const k = OWIDST(idS);
    s1 = k === "verified" ? "done" : k === "pending" || k === "held" ? "review" : "todo";
  }
  const sB = guest || !o ? "todo" : bgc === void 0 ? "load" : bgc;
  let s2 = "todo";
  if (guest || c === null) s2 = "todo";
  else if (c === void 0 || (!cv && ck === void 0)) s2 = "load";
  else if (cv) s2 = "done";
  else if (ck === "err") s2 = "unk";
  else s2 = ck && OWST_OPEN.has(ck.status) ? "review" : "todo";
  let s3 = "todo";
  if (guest) s3 = "todo";
  else if (hs === void 0) s3 = "load";
  else if (hs === "err") s3 = "unk";
  else {
    const b = hs.bg,
      bs = b && b.status,
      bOk = !b || !b.required || b.ok === !0 || bs === "approved";
    s3 = (hs.ok > 0 || hs.none) && bOk ? "done" : hs.open || bs === "submitted" ? "review" : "todo";
  }
  /* lic1: the license step shows only once the server has it; the count and numbers follow. */
  const sL = OWLST(lic),
    _l = 0;
  /* drv1 (Lee, 22 Dec 2026): the summary list is gone. Each step says where it stands on its own heading. */
  const sC = c === void 0 ? "load" : c ? "done" : "todo";
  const sig = [s1, sB, sL, s2, s3, sC, !!(c && c.ac_confirmed_at)].join("|");
  l.useEffect(() => {
    OWSS.id = s1;
    OWSS.bg = sB;
    OWSS.lic = sL;
    OWSS.car = s2;
    OWSS.cd = sC;
    OWSS.ac = c && c.ac_confirmed_at ? "done" : "todo";
    if (!c) OWSS.seats = "load";
    OWSS.hist = s3;
    OWSS.subs.forEach((f) => f());
  }, [sig]);
  return null;
}
const OWSS = { seats: "load", ac: "load", bgr: !1, me: "load", cd: "load", id: "load", bg: "load", lic: "load", car: "load", hist: "load", subs: new Set() };
const owSS = (k, v) => {
  if (OWSS[k] === v) return;
  OWSS[k] = v;
  OWSS.subs.forEach((f) => f());
};
const OWAP = { can: !1, run: null, busy: !1, st: null, subs: new Set() };
/* drv2 (Lee, 22 Dec 13:34): no pills. "(Complete)" beside the title once it is really complete, nothing before that. */
function OwStepOk({ e, k }) {
  const [, bump] = l.useState(0);
  l.useEffect(() => {
    const f = () => bump((x) => x + 1);
    OWSS.subs.add(f);
    f();
    return () => {
      OWSS.subs.delete(f);
    };
  }, []);
  const s = OWSS[k],
    ok = k === "bg" ? OWSS.bgr === !0 : k === "cd" ? s === "done" && OWSS.ac === "done" && (OWSS.seats === "done" || OWSS.seats === "none") : s === "done";
  if (owActive()) return null;
  if (k === "id" && OWSS.bg !== "done") return null; /* the box inside this section is part of it */
  return ok ? a.jsx("i", { "data-ow": "ride-step-complete", className: "ml-0.5 whitespace-nowrap font-normal italic opacity-60", style: { fontSize: 12.5 }, children: t(e, "(Complete)", "(Completo)") }) : null;
}

/* steps2 (21 Dec 2026): a driver with no Uber/DiDi/inDrive history has an honest way through step 3
   (Lee, 14 Oct: they can still join if their car is approved). The choice is the driver's own statement,
   stored server-side (ride_history_decl_set) and shown to admin on the car approval card. */
function owHistPing() {
  try {
    window.dispatchEvent(new Event("ow:hist-decl"));
  } catch (x) {}
}
/* drv2: one ride-history section that asks first. The uploads stay mounted while hidden so the page always knows their state. */
const OWHK = "ow-ride-hist-choice:";
/* home2: a plain radio button. No box, no fill; the whole label is the target. */
const OWRB = ({ on, ow, off, pick, tab, children }) =>
  a.jsxs("button", {
    type: "button",
    role: "radio",
    "aria-checked": on,
    "data-ow": ow,
    disabled: off,
    tabIndex: tab ? 0 : -1,
    onClick: pick,
    style: { minHeight: 44, minWidth: 64, background: "none" },
    className: "ow-tap inline-flex items-center justify-start gap-2.5 pr-3 text-left text-[15px] font-bold disabled:opacity-60",
    children: [
      a.jsx("span", { "aria-hidden": "true", className: "grid h-[22px] w-[22px] shrink-0 place-items-center rounded-full border-2 " + (on ? "border-teal" : "ow-edge"), children: on ? a.jsx("span", { className: "block h-3 w-3 rounded-full bg-teal" }) : null }),
      children,
    ],
  });
/* arrow keys move between the two answers without choosing; Space or Enter chooses */
const owRadKey = (ev) => {
  const q = [...ev.currentTarget.querySelectorAll('[role="radio"]')],
    i = q.indexOf(document.activeElement),
    d = /^Arrow(Right|Down)$/.test(ev.key) ? 1 : /^Arrow(Left|Up)$/.test(ev.key) ? -1 : 0;
  if (!d || i < 0) return;
  ev.preventDefault();
  q[(i + d + q.length) % q.length].focus();
};
function OwHist({ e, o, c, locked }) {
  const [, bump] = l.useState(0),
    [none, setNone] = l.useState(void 0),
    [ask, setAsk] = l.useState(!1),
    [bz, setBz] = l.useState(!1),
    [er, setEr] = l.useState(!1),
    lk = l.useRef(!1);
  l.useEffect(() => {
    const f = () => bump((x) => x + 1),
      z = [OWHC.subs, OWREG.subs, OWSS.subs];
    z.forEach((q) => q.add(f));
    return () => z.forEach((q) => q.delete(f));
  }, []);
  const read = async () => {
    try {
      const r = await OWSB.rpc("ride_history_decl_my");
      if (!r || r.error) return null;
      const d = Array.isArray(r.data) ? r.data[0] : r.data;
      return !!(d && d.no_history);
    } catch (x) {
      return null;
    }
  };
  const save = async (v) => {
    let r;
    try {
      r = await Promise.race([OWSB.rpc("ride_history_decl_set", { p_none: v }), new Promise((_, j) => setTimeout(() => j(new Error("timeout")), 15e3))]);
    } catch (x) {
      r = { error: x };
    }
    if (!r || r.error) return (await read()) === v; /* the reply may be lost while the answer was saved */
    const d = Array.isArray(r.data) ? r.data[0] : r.data;
    return !!(d && !!d.no_history === v);
  };
  const mem = (v) => {
    try {
      v ? sessionStorage.setItem(OWHK + o, v) : sessionStorage.removeItem(OWHK + o);
    } catch (x) {}
  };
  l.useEffect(() => {
    if (!o) return;
    let on = !0;
    read().then((v) => {
      if (!on) return;
      setNone(v);
      if (v) return owHcSet("no");
      let s = null;
      try {
        s = sessionStorage.getItem(OWHK + o);
      } catch (x) {}
      s === "yes" && owHcSet("yes");
    });
    return () => {
      on = !1;
    };
  }, [o]);
  const ap = OWREG.apps,
    n = ap && ap.settled ? (ap.added || 0) + (ap.sent || 0) : 0,
    v = OWHC.v;
  /* somebody who already added or sent screenshots has answered Yes */
  l.useEffect(() => {
    none === !1 && !v && n > 0 && owHcSet("yes");
  }, [none, v, n]);
  async function pick(x, sure) {
    if (lk.current || x === v) return;
    if (x === "no" && n > 0 && !sure) return setAsk(!0);
    lk.current = !0;
    setBz(!0);
    setEr(!1);
    setAsk(!1);
    const ok = x === "yes" && none === !1 ? !0 : await save(x === "no");
    lk.current = !1;
    setBz(!1);
    if (!ok) return setEr(!0);
    setNone(x === "no");
    mem(x === "yes" ? "yes" : "");
    owHcSet(x);
    owHistPing();
    x === "no" && setTimeout(() => owStepsGo(['[data-ow="ride-payout-prompt"]', '[data-ow="ride-finish-box"]']), 60);
  }
  if (!o) return null;
  const opt = (x, en, es) => a.jsx(OWRB, { on: v === x, ow: "ride-hist-" + x, off: bz, tab: v === x || (!v && x === "yes"), pick: () => void pick(x), children: t(e, en, es) });
  return a.jsxs("div", {
    "data-ow": "ride-hist",
    "data-choice": v || "none",
    children: [
      a.jsxs("section", {
        className: "card mt-3 !p-4",
        children: [
          a.jsx("p", { id: "ow-hist-q", className: "text-[15px] font-semibold leading-snug", children: t(e, "Do you have previous rideshare history?", "¿Ya ha manejado con apps de viajes?") }),
          a.jsxs("div", { role: "radiogroup", "aria-labelledby": "ow-hist-q", className: "mt-1 flex flex-wrap gap-x-6", onKeyDown: owRadKey, children: [opt("yes", "Yes", "Sí"), opt("no", "No", "No")] }),
          er ? a.jsx("p", { role: "alert", "data-ow": "ride-hist-err", className: "mt-2 text-[13px] font-bold text-rose-600 dark:text-rose-300", children: t(e, "Could not save. Try again.", "No se pudo guardar. Intente de nuevo.") }) : null,
          ask
            ? a.jsxs("div", {
                role: "alertdialog",
                "aria-labelledby": "ow-hist-ask",
                "data-ow": "ride-hist-ask",
                className: "mt-3 rounded-xl bg-amber-500/10 p-3",
                children: [
                  a.jsx("p", { id: "ow-hist-ask", className: "text-[13.5px] font-semibold leading-snug", children: t(e, "You already added screenshots. Change your answer to No? Nothing is deleted.", "Ya agregó capturas. ¿Cambiar su respuesta a No? No se borra nada.") }),
                  a.jsxs("div", {
                    className: "mt-2 flex gap-2",
                    children: [
                      a.jsx("button", { type: "button", "data-ow": "ride-hist-keep", onClick: () => setAsk(!1), className: "ow-tap ow-edge min-h-[44px] flex-1 rounded-xl border text-[14px] font-bold", children: t(e, "Keep Yes", "Dejar Sí") }),
                      a.jsx("button", { type: "button", "data-ow": "ride-hist-sure", onClick: () => void pick("no", !0), className: "ow-tap ow-edge min-h-[44px] flex-1 rounded-xl border text-[14px] font-bold", children: t(e, "Change to No", "Cambiar a No") }),
                    ],
                  }),
                ],
              })
            : null,
          v === "no" && !ask ? a.jsx("p", { "data-ow": "ride-hist-no-note", className: "mt-2 text-[13px] leading-snug opacity-75", children: t(e, "That is fine. History is not required.", "No hay problema. El historial no es obligatorio.") }) : null,
          v === "yes" && c === null ? a.jsx("p", { className: "mt-2 text-[13px] leading-snug opacity-75", children: t(e, "Save your car first. Then add your screenshots here.", "Primero guarde su carro. Luego agregue sus capturas aquí.") }) : null,
        ],
      }),
      c ? a.jsx("div", { "data-ow": "ride-hist-uploads", style: v !== "yes" ? { display: "none" } : void 0, children: a.jsx(OwHoldBox, { locked: locked, children: a.jsx(OWX2, { lang: e, uid: o, vid: c.id }) }) }, "x2" + c.id) : null,
    ],
  });
}
/* The one Step 1 card. Rendered above the car form while there is no car yet, and in its usual place after. */
function OwGetApproved({ e, o, co, locked }) {
  const [, bump] = l.useState(0);
  l.useEffect(() => {
    const f = () => bump((x) => x + 1);
    OWSS.subs.add(f);
    return () => {
      OWSS.subs.delete(f);
    };
  }, []);
  return a.jsxs("section", {
    "data-ow": "ride-get-approved",
    children: [
      a.jsx(OwSec, {
        keys: ["id", "bg"],
        head: a.jsx(OwStep, { e: e, n: "id", k: "id", en: "ID check", es: "Verificación de identidad" }),
        /* drv5: the background-check box lives inside the ID check, and the ID scan waits for it. Both stay usable at all times. */
        children: a.jsx("div", { "data-ow": "ride-driver-id-slot", className: "empty:hidden", children: a.jsx(OWDID, { lang: e, uid: o, lock: OWSS.bg === "todo" || OWSS.bg === "load", bg: a.jsx(OWBGC, { e: e, o: o, res: OWSS.bgr === !0 }) }) }),
      }),
      o &&
        a.jsx("div", {
          "data-ow": "ride-licence-wrap",
          children: a.jsx(OwSec, {
            keys: ["lic"],
            head: a.jsx(OwStep, { e: e, n: "lic", k: "lic", en: "Driver's license", es: "Licencia de conducción" }),
            children: a.jsx(OwLock, { on: locked, children: a.jsx(OWLIC, { e: e, o: o, nv: owHas(), co: co, locked: locked, rv: owHas() && OWA.s.status === "submitted" }, "c" + o) }),
          }),
        }),
    ],
  });
}
function OwStep({ e, n, k, en, es }) {
  return a.jsx("div", {
    className: "mt-7 flex min-h-[28px] items-center gap-2",
    "data-ow": "ride-step-" + n,
    "data-k": k,
    children: a.jsxs("h2", {
      className: "min-w-0 flex-1 overflow-x-auto whitespace-nowrap font-extrabold leading-tight [scrollbar-width:none]",
      style: { fontSize: "clamp(15px,4.5vw,17px)" },
      children: [t(e, en, es), " ", a.jsx(OwStepOk, { e: e, k: k })],
    }),
  });
}
/* flow1: the one finish button. It names what is still missing and takes the driver there; nothing is sent until
   everything is in. drv2: only the server can say "submitted"; until then the page says what is missing. */
const OWMISS = { n: 1 };
/* the server says the photos it holds are not of the car as saved now, and that reading is newer than our last send */
function owCarFresh() {
  return owHas() && !OWA.s.locked && OWA.at > OWA.sentAt && (OWA.s.missing || []).includes("car");
}
function OwDone({ e, c, uid, locked }) {
  const [, bump] = l.useState(0),
    [msg, setMsg] = l.useState(null),
    [bz, setBz] = l.useState(!1),
    [tm, setTm] = l.useState(!1),
    [srv, setSrv] = l.useState([]),
    inf = l.useRef(!1);
  l.useEffect(() => {
    const f = () => bump((x) => x + 1),
      z = [OWSS.subs, OWREG.subs, OWAP.subs, OWA.subs, OWHC.subs];
    z.forEach((q) => q.add(f));
    f();
    return () => z.forEach((q) => q.delete(f));
  }, []);
  const has = owHas(),
    terms = owTermsOn(),
    car = c ? OWREG.car : null,
    apps = c ? OWREG.apps : null,
    is = (k, ...v) => v.includes(OWSS[k]),
    idOn = typeof document !== "undefined" && !!document.querySelector('[data-ow="ride-driver-id-slot"]:not(:empty)'),
    carIn = !!(car && (car.ready || car.review || car.pend)),
    nA = apps && apps.settled ? apps.ready.length + (apps.sent || 0) : 0,
    L = (en, es) => t(e, en, es);
  /* key: [name in the list, what to do] */
  const NM = {
    me: [L("Your photo", "Su foto"), L("Add your photo.", "Agregue su foto.")],
    id: [L("ID check", "Verificación de identidad"), L("Complete your ID check.", "Complete su verificación.")],
    bg: [L("Background check permission", "Autorización de antecedentes"), L("Check the background box.", "Marque la casilla de antecedentes.")],
    lic: [L("Driver's license", "Licencia de conducción"), L("Add your license and save it.", "Agregue su licencia y guárdela.")],
    cd: [L("Your car", "Su carro"), L("Add your car and save it.", "Agregue su carro y guárdelo.")],
    ac: [L("Air conditioning", "Aire acondicionado"), L("Confirm the air conditioning.", "Confirme el aire acondicionado.")],
    seats: [L("Passenger seats", "Puestos"), L("Confirm your passenger seats.", "Confirme los puestos.")],
    car: [L("Car photos", "Fotos del carro"), L("Add each photo of your car.", "Agregue cada foto de su carro.")],
    hist: [L("Ride history", "Historial de viajes"), OWHC.v === "yes" ? L("Add screenshots from at least one app.", "Agregue capturas de al menos una app.") : L("Choose Yes or No.", "Elija Sí o No.")],
    terms: [L("Driver terms", "Términos para conductores"), L("Check the box to accept.", "Marque la casilla para aceptar.")],
  };
  const miss = [],
    add = (k) => miss.includes(k) || miss.push(k);
  const am = owActive();
  if (!am) {
    is("me", "todo") && add("me");
    idOn && is("id", "todo") && add("id");
    is("bg", "todo") && add("bg");
  }
  is("lic", "todo", "redo") && add("lic");
  c === null && add("cd");
  c && !c.ac_confirmed_at && add("ac");
  c && is("seats", "todo") && add("seats");
  c && !c.verified_at && !carIn && (is("car", "todo") || !!c.owDraft || owCarFresh()) && add("car");
  !am && OWHC.v !== "no" && !(OWHC.v === "yes" && (nA || is("hist", "review", "done"))) && add("hist");
  terms && !tm && add("terms");
  /* something the server refused that this page did not know about: named until the server says it is in */
  srv.forEach((k) => NM[k] && k !== "terms" && has && (OWA.s.missing || []).includes(k) && !(k === "car" && carIn) && !(k === "hist" && nA) && add(k));
  const load = OWA.s === void 0 || c === void 0 || (am ? ["car"] : ["me", "id", "bg", "car", "hist"]).some((k) => OWSS[k] === "load"),
    sent = !!c && (is("car", "review", "done") || !!(car && car.review) || !!c.verified_at),
    flow = !!(window.owFlowOn && window.owFlowOn("drive", uid)),
    mk = miss.join(",");
  OWMISS.n = load ? 1 : miss.length;
  /* drv5: a request is waiting (or an approved profile is open) and nothing has changed: there is nothing to submit yet */
  const same = has && !!OWA.s.open_pending && (["submitted", "edit_requested"].includes(OWA.s.status) || (OWA.s.status === "approved" && !!OWA.s.editing)),
    idle = same && !bz && !OWAP.can && (load || !miss.some((k) => k !== "terms"));
  const why = (ks) => Object.fromEntries(ks.map((k) => [k, (NM[k] || [k, k])[1]]));
  l.useEffect(() => {
    OWBAD.on && owBadSet(!0, why(miss));
    miss.length || setMsg((x) => (x && x.miss ? null : x));
  }, [mk + e + OWHC.v]);
  const SEL = {
    ac: ['[data-ow="ride-car-ac-prompt"]', '[data-ow="ride-car-ac"]', '[data-k="cd"]'],
    seats: ['[data-ow="ride-seats-box"]', '[data-k="cd"]'],
    terms: ['[data-ow="ride-terms"]'],
    bg: ['[data-ow="ride-bg-consent"]', '[data-k="id"]'],
    car: c ? ['[data-k="car"]'] : ['[data-k="cd"]'],
  };
  const go = (k) => owStepsGo(SEL[k] || ['[data-k="' + k + '"]']);
  const mark = (ks) => {
    owBadSet(!0, why(ks));
    setMsg({ miss: !0, m: L("Not submitted yet. Finish the parts marked in red.", "Aún no se envió. Complete las partes marcadas en rojo.") });
    setTimeout(() => go(ks[0]), 40);
  };
  const fin = () => {
    if (window.owFlowDone && window.owFlowDone("drive", uid, {})) return;
    setMsg(null);
    owHas() && owToStatus();
  };
  /* accepted in the language it was read in: another language means another look */
  l.useEffect(() => setTm(!1), [e]);
  const LANG = e === "es" || e === "co" || /^es/i.test(String(e)) ? "es" : "en";
  async function tap() {
    if (inf.current || locked) return;
    setMsg(null);
    if (load) return setMsg({ m: L("Still checking your details. Try again in a moment.", "Todavía estamos revisando sus datos. Intente de nuevo en un momento.") });
    if (miss.length) return void mark(miss);
    inf.current = !0;
    setBz(!0);
    try {
      if (OWA.s === "unk" && (await owAppRead()) === "unk") return void setMsg({ m: L("We could not reach the server. Nothing was submitted. Try again.", "No pudimos conectar. No se envió nada. Intente de nuevo.") });
      if (OWAP.can && OWAP.run) {
        OWAP.st = null;
        try {
          await OWAP.run();
        } catch (x) {}
        if (!(OWAP.st && OWAP.st.ok)) {
          OWAP.st || setMsg({ m: L("That did not go through. Try again.", "No se pudo enviar. Intente de nuevo.") });
          return;
        }
      } else if (!sent) {
        setMsg({ m: L("Your car photos are not ready to send yet. Check that section.", "Las fotos de su carro aún no están listas para enviar. Revise esa sección.") });
        return void go("car");
      }
      if (!owHas() || owLocked()) return void fin();
      const r = await owAppSubmit(uid, LANG);
      if (r.ok) {
        setSrv([]);
        owBadSet(!1, {});
        return void fin();
      }
      if (r.missing) {
        await owAppRead();
        setSrv(r.missing);
        if (r.missing[0] === "terms") return void setMsg({ m: L("The driver terms changed. Reload this page and accept them again.", "Los términos cambiaron. Recargue esta página y acéptelos de nuevo.") });
        return void mark(r.missing);
      }
      setMsg({ m: L("We could not confirm it was submitted. Tap Submit again. Nothing is sent twice.", "No pudimos confirmar el envío. Toque Enviar de nuevo. Nada se envía dos veces.") });
    } finally {
      inf.current = !1;
      setBz(!1);
    }
  }
  if ((owLocked() || (idle && flow)) && !bz)
    return flow
      ? a.jsx("section", { "data-ow": "ride-finish-box", className: "mt-7", children: a.jsx("button", { type: "button", "data-ow": "ride-finish-next", onClick: fin, className: "btn-primary min-h-[52px] w-full text-[16px]", children: L("Continue", "Continuar") }) })
      : a.jsx(OwSent, { e: e });
  if (idle && owActive() && OWA.s.status !== "approved") return null; /* the card at the top already says it is in review */
  if (idle)
    return a.jsxs("section", { "data-ow": "ride-finish-box", "data-idle": "1", className: "mt-7", children: [
      OWA.s.status === "approved" ? null : a.jsx(OwSent, { e: e, on: !0 }),
      a.jsx("button", { type: "button", "data-ow": "ride-finish", disabled: !0, "aria-describedby": "ow-idle", className: "btn-primary mt-3 min-h-[52px] w-full text-[16px] disabled:opacity-50", children: L("Submit for review", "Enviar a revisión") }),
      a.jsx("p", { id: "ow-idle", "data-ow": "ride-idle", className: "mt-2 text-center text-[13.5px] opacity-75", children: L("Turns on when you change something.", "Se activa cuando cambie algo.") }),
    ] });
  if (OWA.s === "none" && sent && !miss.length && !load && !flow && !OWAP.can && !bz) return null;
  return a.jsxs("section", {
    "data-ow": "ride-finish-box",
    className: "mt-7",
    children: [
      terms ? a.jsx(OwTerms, { e: e, on: tm, onChange: setTm, off: bz }) : null,
      a.jsx("button", {
        type: "button",
        "data-ow": "ride-finish",
        "data-missing": miss.length,
        disabled: !!locked || bz,
        "aria-busy": bz,
        onClick: () => void tap(),
        className: "btn-primary min-h-[52px] w-full text-[16px] disabled:opacity-50",
        children: bz ? L("Submitting…", "Enviando…") : L("Submit for review", "Enviar a revisión"),
      }),
      miss.length && !load
        ? a.jsxs("div", {
            "data-ow": "ride-missing",
            className: "mt-1 flex items-center overflow-x-auto whitespace-nowrap text-[13.5px] [scrollbar-width:none]",
            children: [
              a.jsx("span", { className: "shrink-0 opacity-75", children: L("Missing:", "Falta:") + "\u00a0" }),
              ...miss.map((k, i) =>
                a.jsxs(
                  l.Fragment,
                  {
                    children: [
                      a.jsx("button", { type: "button", "data-ow": "ride-missing-" + k, onClick: () => go(k), className: "ow-tap min-h-[44px] shrink-0 font-semibold underline underline-offset-4", children: NM[k][0] }),
                      i < miss.length - 1 ? a.jsx("span", { className: "shrink-0", children: ",\u00a0" }) : null,
                    ],
                  },
                  k,
                ),
              ),
            ],
          })
        : null,
      msg && msg.m ? a.jsx("p", { role: "alert", "data-ow": "ride-finish-msg", className: "mt-1 text-[13.5px] font-semibold text-rose-600 dark:text-rose-300", children: msg.m }) : null,
    ],
  });
}
/* class1: air conditioning is a platform standard. It is shown as a requirement, never as a choice. */
function OwAcBox({ e, checked, locked, onChange }) {
  return a.jsxs("label", {
    "data-ow": "ride-car-ac",
    className: "ow-edge flex min-h-[44px] items-start gap-3 rounded-2xl border-2 p-3",
    children: [
      a.jsx("input", {
        type: "checkbox",
        checked: !!checked,
        disabled: !!locked,
        onChange: (ev) => onChange(ev.target.checked),
        className: "mt-0.5 h-5 w-5 shrink-0 accent-teal",
      }),
      a.jsxs("span", {
        className: "min-w-0 flex-1",
        children: [
          a.jsx("span", { className: "block text-[14.5px] font-bold", children: t(e, "My car has air conditioning", "Mi carro tiene aire acondicionado") }),
          a.jsx("span", { className: "block text-[12.5px] opacity-65", children: t(e, "Required. Every OneRide car must have working air conditioning.", "Obligatorio. Todo carro de OneRide debe tener aire acondicionado que funcione.") }),
        ],
      }),
    ],
  });
}
/* class1: a driver saved before this rule is asked once to confirm the car type and the air conditioning. */
function OwAcPrompt({ e, c, o, onOk }) {
  const [ok, setOk] = l.useState(!!c.ac_confirmed_at),
    [on, setOn] = l.useState(!1),
    [bz, setBz] = l.useState(!1),
    [er, setEr] = l.useState(!1);
  if (ok) return null;
  async function go() {
    if (!on || bz) return;
    setBz(!0);
    setEr(!1);
    try {
      const q = await OWSB.from("ride_vehicles").update({ ac_confirmed_at: new Date().toISOString() }).eq("owner_id", o).eq("id", c.id).select("id");
      if (q.error || !(Array.isArray(q.data) && q.data.length)) throw q.error || new Error("none");
      setOk(!0);
      onOk && onOk(new Date().toISOString());
      window.dispatchEvent(new Event("ow:car-saved"));
    } catch {
      setEr(!0);
    }
    setBz(!1);
  }
  return a.jsxs("section", {
    "data-ow": "ride-car-ac-prompt",
    className: "card mt-4 !p-4",
    children: [
      a.jsx("h2", { className: "text-[16px] font-extrabold", children: t(e, "Confirm your car", "Confirme su carro") }),
      a.jsx("p", {
        className: "mt-1 overflow-x-auto whitespace-nowrap text-[13.5px] opacity-80",
        children: t(e, "Your car type is ", "El tipo de su carro es ") + owCN(e, c.vehicle_class || "comfort") + ". " + t(e, "Passengers are priced by this type.", "A los pasajeros se les cobra según este tipo."),
      }),
      a.jsx("div", { className: "mt-3", children: a.jsx(OwAcBox, { e: e, checked: on, locked: false, onChange: setOn }) }),
      er ? a.jsx("p", { role: "alert", className: "mt-2 text-sm font-bold text-rose-600 dark:text-rose-300", children: t(e, "Could not save. Try again.", "No se pudo guardar. Intente de nuevo.") }) : null,
      a.jsx("button", {
        type: "button",
        "data-ow": "ride-car-ac-confirm",
        disabled: !on || bz,
        onClick: go,
        className: "btn-primary mt-3 min-h-[44px] w-full disabled:opacity-50",
        children: bz ? t(e, "Saving…", "Guardando…") : t(e, "Confirm", "Confirmar"),
      }),
    ],
  });
}
function OwSummary({ e, c, MK, N, onEdit, locked, reqSlot }) {
  /* drv3 (Lee, 23 Dec): status first, then one block with the whole car and one Edit for it. "Reviewing" is said only once the application is in. */
  const inR = owHas() && ["submitted", "edit_requested"].includes(OWA.s.status),
    line = c.verified_at
      ? null
      : inR
        ? t(e, "We're reviewing your car for approval.", "Estamos revisando su carro para aprobarlo.")
        : N
          ? t(e, "Saved. Submit your profile below and we'll review your car for approval.", "Guardado. Envíe su perfil abajo y revisaremos su carro para aprobarlo.")
          : null;
  return a.jsxs("section", {
    className: "card mt-4 !p-4",
    "data-ow": "ride-car-summary",
    children: [
      line
        ? a.jsx("p", { role: "status", "data-ow": "ride-car-saved", className: "mb-4 rounded-xl bg-teal/10 p-3 text-[13.5px] font-semibold leading-snug", children: line })
        : null,
      a.jsxs("div", {
        className: "flex items-start gap-3",
        children: [
          a.jsxs("div", {
            className: "min-w-0 flex-1",
            children: [
              a.jsx("h2", { "data-ow": "ride-car-summary-name", className: "text-[19px] font-extrabold leading-tight", children: OWNM(c) }),
              a.jsx("p", { className: "mt-1 text-[14px] opacity-75", children: [c.colour, c.plate ? t(e, "Plate ", "Placa ") + c.plate : null].filter(Boolean).join(" · ") }),
              c.verified_at ? a.jsx("span", { className: owChip + " mt-1 inline-block", children: t(e, "Verified", "Verificado") }) : null,
            ],
          }),
          a.jsx("button", {
            type: "button",
            "data-ow": "ride-car-edit",
            "aria-label": t(e, "Edit car", "Editar carro"),
            disabled: !!locked,
            onClick: onEdit,
            className: "ow-tap ow-edge min-h-[44px] shrink-0 rounded-xl border px-4 text-[14px] font-bold disabled:opacity-50",
            children: t(e, "Edit", "Editar"),
          }),
        ],
      }),
      a.jsx("div", { className: "mt-3", children: a.jsx(OwType, { e: e, r: k(c), MK: MK, c: c, act: !0, after: reqSlot }) }),
      /* The default "Add your photos / Your car is saved" prompt is hidden here (photos live lower on the page).
         Pending, approved and rejected messages still show. */
      a.jsx("style", { children: '[data-ow="ride-car-summary-status"][data-state="none"],[data-ow="ride-car-summary-status"][data-state="wait"]{display:none}' }),
      c.owDraft && !c.verified_at ? null : a.jsx(OWCS, { lang: e, vehicle: c, here: !0, dataOw: "ride-car-summary-status" }),
    ],
  });
}
/* STD2 flag: OFF unless localStorage ow:std=1 (server flag wiring is a later release step) */
function STD_ON() {
  try {
    return localStorage.getItem("ow:std") === "1";
  } catch {
    return !1;
  }
}
function OwApply({ e, c, uid }) {
  const [, bump] = l.useState(0),
    [st, setSt0] = l.useState(null),
    setSt = (v) => ((OWAP.st = v), setSt0(v)),
    [co, setCo] = l.useState(!1),
    [stdY, setStdY] = l.useState(0),
    [stdA, setStdA] = l.useState(!1),
    inf = l.useRef(!1),
    prev = l.useRef({ a: 0, p: 0 });
  /* STD1: driver standards confirmation, per car; UI only */
  l.useEffect(() => {
    setStdY(0);
    setStdA(!1);
  }, [c.id]);
  l.useEffect(() => {
    const f = () => bump((x) => x + 1);
    OWREG.subs.add(f);
    return () => {
      OWREG.subs.delete(f);
    };
  }, []);
  const car = OWREG.car,
    apps = OWREG.apps,
    scoped = !!(apps && apps.uid === uid && apps.vid === c.id),
    settled = scoped && !!apps.settled,
    carOnlyOk = scoped && co && apps.hyd === "unavailable" && apps.ls === "ready",
    nA = scoped && settled ? apps.ready.length : 0,
    nSent = scoped && settled ? apps.sent || 0 : 0,
    carDone = !!c.verified_at || !!(car && car.review),
    carReady = !!(car && car.ready),
    busyX = !!(st && st.busy) || !!(apps && apps.busy) || !!(car && car.busy),
    rmBlk = owRmGet(uid, c.id),
    blocked = !!(car && (car.pend || car.unk)) || rmBlk,
    stdOk = !STD_ON() || (stdY === 1 && stdA),
    can =
      !busyX &&
      !blocked &&
      stdOk &&
      (settled || carOnlyOk) &&
      (carReady || (carDone && nA > 0));
  const phN = car ? car.out + car.ins : 0;
  /* UX3: once the application is in, the grey button goes away and the box says "Request sent". It comes back
     the moment there is something new to send (can turns true) or a send fails. */
  const sentBox =
    !(st && (st.busy || st.err)) &&
    !can &&
    ((st && st.ok) || !!(car && car.review && !busyX && !blocked && (settled || carOnlyOk)));
  l.useEffect(() => {
    const f = () => bump((x) => x + 1);
    OWA.subs.add(f);
    OWSS.subs.add(f);
    return () => {
      OWA.subs.delete(f);
      OWSS.subs.delete(f);
    };
  }, []);
  l.useEffect(() => {
    sentBox && window.dispatchEvent(new Event("ow:applied"));
  }, [sentBox]);
  l.useEffect(() => {
    if ((nA > prev.current.a || phN > prev.current.p) && st && !st.busy)
      setSt(null);
    prev.current = { a: nA, p: phN };
  }, [nA, phN]);
  l.useEffect(() => {
    if (settled && co) setCo(!1);
  }, [settled]);
  const same = (pl, k, sg) => {
    const cu = OWREG.apps;
    if (
      !(
        cu &&
        cu.uid === pl.uid &&
        cu.vid === pl.vid &&
        cu.sigs &&
        cu.sigs[k] === sg &&
        cu.ready.some((x) => x[0] === k)
      )
    )
      return false;
    /* the durable draft revision, when it is known, must still be the one that was authorized */
    const rv = pl.rv && pl.rv[k],
      nw = cu.rev ? cu.rev(k) : "";
    return !(rv && nw && rv !== nw);
  };
  async function run() {
    if (inf.current) return;
    if (!stdOk) {
      setSt({
        err: !0,
        msg: t(
          e,
          "Confirm the driver standards and the accuracy box first. Nothing was sent.",
          "Primero confirme los estándares del conductor y la casilla de veracidad. No se envió nada.",
        ),
      });
      return;
    }
    if (owRmGet(uid, c.id)) {
      setSt({
        err: !0,
        msg: t(
          e,
          "Check your car removal first. Nothing was sent.",
          "Revise primero la eliminación de su carro. No se envió nada.",
        ),
      });
      return;
    }
    const A0 = OWREG.apps;
    if (
      !A0 ||
      A0.uid !== uid ||
      A0.vid !== c.id ||
      !(A0.settled || (co && A0.hyd === "unavailable" && A0.ls === "ready"))
    ) {
      setSt({
        err: !0,
        msg: t(
          e,
          "We are still checking your saved screenshots. Nothing was sent. Try again in a moment.",
          "Todavía estamos revisando sus capturas guardadas. No se envió nada. Intente de nuevo en un momento.",
        ),
      });
      return;
    }
    inf.current = !0;
    setSt({ busy: !0 });
    const rv0 = {};
    if (A0.settled) A0.ready.forEach(([k]) => (rv0[k] = A0.rev ? A0.rev(k) : ""));
    const plan = {
        uid: uid,
        vid: c.id,
        list: A0.settled ? A0.ready.map(([k, n]) => [k, n, A0.sigs[k]]) : [],
        rv: rv0,
        carSig: OWREG.car ? OWREG.car.sig : "",
        hadCar: carReady,
      },
      good = [],
      rej = [],
      unk = [],
      bad = [],
      chg = [];
    const L = (en, es) => t(e, en, es);
    /* one line per outcome group, so a verified app is never listed as in review and a rejection is never hidden */
    const grp = (carTxt) => {
      const ver = good.filter((x) => x.t === "verified").map((x) => x.n),
        pen = good.filter((x) => x.t === "pending").map((x) => x.n),
        p = [];
      if (ver.length) p.push(L("Verified: " + ver.join(", ") + ".", "Verificadas: " + ver.join(", ") + "."));
      if (pen.length) p.push(L("In review: " + pen.join(", ") + ".", "En revisión: " + pen.join(", ") + "."));
      if (rej.length)
        p.push(
          L(
            "Not approved: " + rej.join(", ") + ". See the reason on the app card, add new screens and send again.",
            "No aprobado: " +
              rej.join(", ") +
              ". Vea el motivo en la tarjeta de la app, agregue pantallas nuevas y envíe de nuevo.",
          ),
        );
      if (unk.length)
        p.push(
          L(
            "We could not confirm " +
              unk.join(", ") +
              " went through. It may have. Your screenshots are saved. Tap Submit again. Nothing is sent twice.",
            "No pudimos confirmar que " +
              unk.join(", ") +
              " se envió. Puede que sí. Sus capturas están guardadas. Toque Enviar de nuevo. Nada se envía dos veces.",
          ),
        );
      if (bad.length)
        p.push(
          L(
            (good.length || rej.length || unk.length ? "" : "Nothing was sent. ") +
              "Not finished: " +
              bad.join(", ") +
              ". Check the message on the app card and tap Submit again.",
            (good.length || rej.length || unk.length ? "" : "No se envió nada. ") +
              "No terminó: " +
              bad.join(", ") +
              ". Revise el mensaje en la tarjeta de la app y toque Enviar de nuevo.",
          ),
        );
      if (carTxt) p.push(carTxt);
      return p.join("\n");
    };
    try {
      for (const [k, n, sg] of plan.list) {
        if (!same(plan, k, sg)) {
          chg.push(n);
          break;
        }
        let o = null;
        try {
          o = await OWREG.apps.send(k);
        } catch {}
        const ty = o && o.t;
        if (ty === "pending" || ty === "verified") good.push({ n, t: ty });
        else if (ty === "rejected") rej.push(n);
        else if (ty === "unknown") unk.push(n);
        else bad.push(n);
      }
      const handled = good.length + rej.length + unk.length + bad.length > 0;
      if (chg.length) {
        setSt({
          err: !0,
          msg: L(
            "Your application changed before " +
              chg.join(", ") +
              " was sent. Check it and tap Submit again." +
              (handled ? " Already handled: " + grp("") : ""),
            "Su solicitud cambió antes de enviar " +
              chg.join(", ") +
              ". Revísela y toque Enviar de nuevo." +
              (handled ? " Ya procesado: " + grp("") : ""),
          ),
        });
        return;
      }
      if (unk.length || bad.length) {
        setSt({
          err: !0,
          msg: grp(
            plan.hadCar
              ? L(
                  "Car photos: not sent yet. Tap Submit again.",
                  "Fotos del carro: aún no se enviaron. Toque Enviar de nuevo.",
                )
              : "",
          ),
        });
        return;
      }
      let rs = null;
      if (plan.hadCar) {
        const cr = OWREG.car;
        if (!(cr && cr.ready && cr.sig === plan.carSig && cr.vid === c.id)) {
          setSt({
            err: !0,
            msg: L(
              "Your car photos changed. Check them and tap Submit again." +
                (handled ? " Already handled: " + grp("") : ""),
              "Las fotos de su carro cambiaron. Revíselas y toque Enviar de nuevo." +
                (handled ? " Ya procesado: " + grp("") : ""),
            ),
          });
          return;
        }
        try {
          owSubm = !0;
          rs = await OWREG.car.send();
        } catch {
        } finally {
          owSubm = !1;
        }
        if (!rs || !rs.ok) {
          setSt({
            err: !0,
            msg: handled
              ? grp(
                  L(
                    "Car photos: did not go through. Tap Submit again to finish. Nothing is sent twice.",
                    "Fotos del carro: no se enviaron. Toque Enviar de nuevo para terminar. Nada se envía dos veces.",
                  ),
                )
              : L(
                  "The car photos did not go through. Your changes are saved. Tap Submit again.",
                  "Las fotos del carro no se enviaron. Sus cambios están guardados. Toque Enviar de nuevo.",
                ),
          });
          return;
        }
      }
      const carRej = !!(rs && rs.status === "rejected"),
        ver = good.filter((x) => x.t === "verified"),
        pen = good.filter((x) => x.t === "pending"),
        allVer = good.length > 0 && pen.length === 0,
        okN = good.map((x) => x.n),
        carTxt = rs
          ? carRej
            ? L(
                "Your car photos were not approved. The reason is above. Add new photos and send again.",
                "Las fotos de su carro no fueron aprobadas. El motivo está arriba. Agregue fotos nuevas y envíe de nuevo.",
              )
            : rs.status === "approved"
              ? L("Your car is approved.", "Su carro está aprobado.")
              : L("Your car photos are being reviewed.", "Las fotos de su carro están en revisión.")
          : "",
        appTxt = okN.length
          ? allVer
            ? L(
                "Your ride apps (" + okN.join(", ") + ") are verified.",
                "Sus apps de viajes (" + okN.join(", ") + ") están verificadas.",
              )
            : L(
                "Your ride apps (" + okN.join(", ") + ") are being reviewed.",
                "Sus apps de viajes (" + okN.join(", ") + ") están en revisión.",
              )
          : "";
      if (rej.length || carRej) {
        setSt({ err: !0, msg: grp(carTxt) });
        return;
      }
      if (ver.length && pen.length) {
        setSt({ ok: !0, msg: L("Sent. ", "Enviado. ") + grp(carTxt) });
        return;
      }
      if (okN.length && !allVer) {
        const carOk = !!(rs && rs.status === "approved");
        setSt({
          ok: !0,
          msg: carOk
            ? L(
                "Sent. Your car is approved and your ride apps are being reviewed.",
                "Enviado. Su carro está aprobado y sus apps de viajes están en revisión.",
              )
            : plan.hadCar
              ? L(
                  "Sent. Your car and ride apps are being reviewed together.",
                  "Enviado. Su carro y sus apps de viajes se revisan juntos.",
                )
              : L("Sent. Your ride apps are being reviewed.", "Enviado. Sus apps de viajes están en revisión."),
        });
        return;
      }
      const tx = [carTxt, appTxt].filter(Boolean).join(" ");
      setSt({
        ok: !0,
        msg: tx ? L("Sent. ", "Enviado. ") + tx : L("Sent.", "Enviado."),
      });
    } catch {
      setSt({
        err: !0,
        msg: L(
          "We couldn't confirm it was sent. Tap Submit again. Nothing is sent twice.",
          "No pudimos confirmar el envío. Toque Enviar de nuevo. Nada se envía dos veces.",
        ),
      });
    } finally {
      inf.current = !1;
    }
  }
  OWAP.can = can;
  OWAP.run = run;
  OWAP.busy = busyX;
  l.useEffect(() => {
    OWAP.subs.forEach((f) => f());
  }, [can, busyX]);
  l.useEffect(
    () => () => {
      OWAP.can = !1;
      OWAP.run = null;
      OWAP.subs.forEach((f) => f());
    },
    [],
  );
  /* drv2: "Sent for review" only where the server has no applications yet, and only when nothing is missing. Otherwise the status block speaks. */
  if (sentBox && !(OWA.s === "none" && OWMISS.n === 0)) return null;
  if (carDone && nA === 0 && !st && !sentBox) return null;
  if (settled && !rmBlk && !sentBox && !(st && st.msg) && !STD_ON()) return null;
  return a.jsxs("section", {
    className: "card mt-3 !p-4",
    "data-ow": "ride-apply",
    children: [
      !settled
        ? a.jsxs("div", {
            "data-ow": "ride-apply-unsettled",
            role: "status",
            className: "mt-2 text-[12.5px] leading-snug opacity-80",
            children: [
              !scoped || (apps && apps.hyd === "loading")
                ? t(
                    e,
                    "Checking your saved screenshots…",
                    "Revisando sus capturas guardadas…",
                  )
                : apps && apps.hyd === "unavailable"
                  ? t(
                      e,
                      "We could not read your saved ride-app screenshots. Try again before you send.",
                      "No pudimos leer sus capturas guardadas de las apps. Intente de nuevo antes de enviar.",
                    )
                  : t(
                      e,
                      "Checking your ride apps…",
                      "Revisando sus apps de viajes…",
                    ),
              scoped && apps.hyd === "unavailable"
                ? a.jsxs("span", {
                    className: "mt-1 flex flex-wrap gap-2",
                    children: [
                      a.jsx("button", {
                        type: "button",
                        "data-ow": "ride-apply-retry-read",
                        onClick: () => apps.retryHyd && apps.retryHyd(),
                        className:
                          "ow-tap min-h-11 px-2 text-[13px] font-bold underline underline-offset-4",
                        children: t(e, "Try again", "Intentar de nuevo"),
                      }),
                      carReady
                        ? a.jsx("button", {
                            type: "button",
                            "data-ow": "ride-apply-car-only",
                            onClick: () => setCo(!0),
                            "aria-pressed": co,
                            className:
                              "ow-tap min-h-11 px-2 text-[13px] font-bold underline underline-offset-4",
                            children: co
                              ? t(e, "Car photos only: on", "Solo fotos del carro: sí")
                              : t(
                                  e,
                                  "Submit car photos only",
                                  "Enviar solo fotos del carro",
                                ),
                          })
                        : null,
                    ],
                  })
                : null,
            ],
          })
        : null,
      rmBlk
        ? a.jsx("p", {
            role: "status",
            "data-ow": "ride-apply-rm-blocked",
            className: "mt-2 text-[12.5px] leading-snug opacity-80",
            children: t(
              e,
              "Check your car removal first. Nothing can be sent until then.",
              "Revise primero la eliminación de su carro. No se puede enviar nada hasta entonces.",
            ),
          })
        : null,
      !STD_ON() ? null : a.jsxs("div", {
        "data-ow": "ride-standards",
        className: "ow-edge mt-4 rounded-xl border p-3",
        children: [
          a.jsx("h3", {
            className: "text-[14px] font-extrabold",
            children: t(e, "Driver standards", "Estándares del conductor"),
          }),
          a.jsx("ul", {
            "data-ow": "ride-standards-list",
            className: "mt-2 list-disc space-y-1 pl-5 text-[13px] leading-snug",
            children: [
          a.jsx("li", { children: t(e, "Car is 10 years old or newer.", "Carro de 10 años o menos.") }),
          a.jsx("li", { children: t(e, "Clean inside and out, and kept clean.", "Limpio por dentro y por fuera, y se mantiene limpio.") }),
          a.jsx("li", { children: t(e, "No smells: no cigarette smoke, no body odor.", "Sin olores: sin humo de cigarrillo ni olor corporal.") }),
          a.jsx("li", { children: t(e, "Air conditioning works, with the windows up.", "El aire acondicionado funciona, con las ventanas arriba.") }),
          a.jsx("li", { children: t(e, "Temperature set to what the passenger asks.", "Temperatura según lo que pida el pasajero.") }),
          a.jsx("li", { children: t(e, "Music the passenger asks for, or none.", "Música que pida el pasajero, o ninguna.") }),
          a.jsx("li", { children: t(e, "Quiet if the passenger does not want to talk.", "En silencio si el pasajero no quiere conversar.") }),
            ],
          }),
          a.jsx("p", {
            className: "mt-2 text-[12.5px] leading-snug opacity-70",
            children: t(
              e,
              "A car that is old or often reported as unclean can lose access until you show it is fixed.",
              "Un carro viejo o reportado con frecuencia como sucio puede perder el acceso hasta que muestre que lo arregló.",
            ),
          }),
          a.jsx("p", {
            id: "ow-std-q",
            className: "mt-3 text-[13.5px] font-bold",
            children: t(e, "Do you meet these standards?", "¿Cumple estos estándares?"),
          }),
          a.jsxs("div", {
            role: "radiogroup",
            "aria-labelledby": "ow-std-q",
            onKeyDown: owRadKey,
            className: "mt-1 flex flex-wrap gap-x-6",
            children: [
              a.jsx(OWRB, { on: stdY === 1, ow: "ride-standards-yes", tab: stdY !== 2, pick: () => setStdY(1), children: t(e, "Yes", "Sí") }),
              a.jsx(OWRB, { on: stdY === 2, ow: "ride-standards-no", tab: stdY === 2, pick: () => setStdY(2), children: t(e, "No", "No") }),
            ],
          }),
          stdY === 2
            ? a.jsx("p", {
                role: "status",
                "data-ow": "ride-standards-no-note",
                className: "mt-2 text-[12.5px] leading-snug text-rose-600 dark:text-rose-300",
                children: t(
                  e,
                  "You can send once your car meets them.",
                  "Podrá enviar cuando su carro los cumpla.",
                ),
              })
            : null,
          a.jsxs("label", {
            className: "mt-3 flex min-h-11 items-start gap-3 text-[13px] leading-snug",
            children: [
              a.jsx("input", {
                type: "checkbox",
                "data-ow": "ride-standards-accurate",
                checked: stdA,
                onChange: (ev) => setStdA(ev.target.checked),
                className: "mt-0.5 h-5 w-5 shrink-0",
              }),
              a.jsx("span", {
                children: t(
                  e,
                  "The information and the photos of me and my car are genuine, accurate and up to date.",
                  "La información y las fotos mías y de mi carro son auténticas, exactas y actuales.",
                ),
              }),
            ],
          }),
        ],
      }),
      sentBox
        ? a.jsxs("div", {
            "data-ow": "ride-apply-sent",
            role: "status",
            children: [
              a.jsxs("div", {
                className:
                  "mt-3 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border px-3 text-[15px] font-extrabold",
                style: { borderColor: "#14B8A6", background: "rgba(20,184,166,.12)", color: "inherit" },
                children: [
                  a.jsx("svg", {
                    width: 18,
                    height: 18,
                    viewBox: "0 0 24 24",
                    fill: "none",
                    stroke: "#14B8A6",
                    strokeWidth: 3,
                    strokeLinecap: "round",
                    strokeLinejoin: "round",
                    "aria-hidden": "true",
                    children: a.jsx("path", { d: "M5 12l5 5L20 7" }),
                  }),
                  a.jsx("span", { children: t(e, "Sent for review", "Enviado a revisión") }),
                ],
              }),
              a.jsx("p", {
                "data-ow": "ride-apply-sent-note",
                className: "mt-2 text-center text-[12.5px] leading-snug opacity-75",
                children: t(
                  e,
                  "Your profile is being reviewed by the team and will respond shortly.",
                  "Su perfil está siendo revisado por el equipo y le responderemos pronto.",
                ),
              }),
            ],
          })
        : null,
      st && st.msg && !sentBox
        ? a.jsx("p", {
            role: st.err ? "alert" : "status",
            "data-ow": "ride-apply-status",
            style: { whiteSpace: "pre-line" },
            className:
              "mt-3 text-[13.5px] font-bold leading-snug " +
              (st.err ? "text-rose-600 dark:text-rose-300" : ""),
            children: st.msg,
          })
        : null,
    ],
  });
}

function ie() {
  const { lang: e } = Y();
  OWX(e);
  const { userId: o } = q(),
    g = $() === "CO",
    MK = g ? "co" : "us",
    [IO, setIO] = l.useState(null),
    [cR, m] = l.useState(void 0),
    [r, p] = l.useState(C),
    [i, v] = l.useState(!1),
    [x, d] = l.useState(null),
    [N, h] = l.useState(!1),
    [w, y] = l.useState(!1),
    [OWED, setOWED] = l.useState(!1),
    [owAcF, setOwAcF] = l.useState(!1),
    [RME, setRME] = l.useState(null),
    [RMK, setRMK] = l.useState(null),
    [OWN, setOWN] = l.useState(null),
    [LE, setLE] = l.useState(0),
    [owV, setOwV] = l.useState(null), [owBT, setOwBT] = l.useState(!1), owBE = l.useEffect(() => { const z = setTimeout(() => setOwBT(!0), 8e3); return () => clearTimeout(z); }, []),
    [OWLK, setOWLK] = l.useState(0),
    rmR = l.useRef(!1),
    rmT = l.useRef(null),
    svHold = l.useRef(false),
    owSvAt = l.useRef(null),
    owRmEff = l.useEffect(() => () => owRmSet(null, null), []),
    rr0 = l.useRef(null),
    svIn = l.useRef(!1),
    { ask: u, gate: j } = V(),
    APP = owAppUse(o),
    lkd = owLocked(),
    [rnw, setRnw] = l.useState(!1),
    [chB, setChB] = l.useState(!1),
    [chC, setChC] = l.useState(!1),
    [chE, setChE] = l.useState(null),
    chL = l.useRef(!1),
    c = l.useMemo(() => owOver(cR, APP), [cR, APP]),
    [nph, setNph] = l.useState(!1),
    meR = l.useRef(!1),
    meOk = owHas() && !(OWA.s.missing || []).includes("me");
  if (APP !== void 0 && !meOk) meR.current = !0;
  const noMe = meR.current;
  l.useEffect(() => {
    APP !== void 0 && !noMe && owSS("me", "done");
  }, [APP, noMe]);
  const owCH = owActive() && !owChanging();
  l.useEffect(() => { if (owCH) { setOWED(!1); setRnw(!1); setChC(!1); setNph(!1); setOWN(null); } }, [owCH]);
  l.useEffect(() => {
    if (!o) {
      m(null);
      const w0 = rr0.current;
      w0 && I(w0);
      const n = S();
      n && p(n);
      return;
    }
    let s = !0;
    setLE(0);
    return (
      E(o)
        .then((n) => {
          s && (m(n), p(n ? k(n) : (S() ?? C)), setLE(0));
        })
        .catch(() => {
          s && setLE(1);
        }),
      () => {
        s = !1;
      }
    );
  }, [o, OWLK]);
  const mkRef = l.useRef(MK);
  l.useEffect(() => {
    if (mkRef.current === MK) return;
    mkRef.current = MK;
    p((f) => {
      if (f.clsTouched) return f;
      const z = CG(f.make, f.model, f.year, MK);
      if (!z) return f;
      const lx = !!f.luxury;
      return f.vehicleClass === z.cls && !!f.luxury === lx
        ? f
        : { ...f, vehicleClass: z.cls, luxury: lx };
    });
  }, [MK]);
  const A = new Date().getFullYear() + 1,
    L = (s, n) => {
      rv.current++;
      if (s === "model") {
        mdk.current = owSq(rr.current.make);
        mg.current++;
      }
      (p((f) => {
        const g = { ...f, [s]: n };
        return g;
      }),
        h(!1),
        d(null));
    };
  const [okm, setOkm] = l.useState({
      mk: "",
      mu: !1,
      md: "",
      du: !1,
      ym: "",
      yy: 0,
      sv: null,
      rt: !1,
    }),
    rr = l.useRef(r),
    okr = l.useRef(okm),
    rv = l.useRef(0),
    mdk = l.useRef(null),
    mg = l.useRef(0);
  rr.current = r;
  okr.current = okm;
  /* ret1: a car that is not saved yet is kept in this tab as it is typed */
  const dirty = c === null && ["year", "make", "model", "colour", "plate"].some((f) => String(r[f] || "").trim());
  l.useEffect(() => {
    if (!o || !dirty) return;
    rr0.current = r;
    I(r);
  }, [o, dirty, r]);
  l.useEffect(() => {
    c && (rr0.current = null);
  }, [c]);
  const mdMk = () =>
    mdk.current === null ? owSq(rr.current.make) : mdk.current;
  l.useEffect(() => {
    if (mdk.current === null && c !== void 0)
      mdk.current = owSq(rr.current.make);
  }, [c]);
  const setOk = (pt) => {
    okr.current = { ...okr.current, ...pt };
    setOkm(okr.current);
  };
  const yrV = (R) => {
    const n = Number(R.year);
    return Number.isInteger(n) && n >= 1980 && n <= A ? n : null;
  };
  const svK = (R) => owSq(R.make) + "|" + owSq(R.model) + "|" + Number(R.year);
  const accF = (f, R) => {
    const O = okr.current,
      nm = owSq(R.make),
      nd = owSq(R.model),
      sv = O.sv && c && O.sv.k === svK(c) ? O.sv : null;
    if (f === "make") {
      if (!nm) return null;
      if (O.mk === nm) return O.mu ? "u" : "l";
      if (c && owSq(c.make) === nm)
        return sv && sv.mu && !c.verified_at ? "u" : "l";
      return null;
    }
    if (!nd || !accF("make", R)) return null;
    const y = yrV(R);
    if (O.md === nd && O.ym === nm && O.yy === (y || 0))
      return O.du ? "u" : "l";
    if (y && c && svK(R) === svK(c))
      return sv && sv.du && !c.verified_at ? "u" : "l";
    return null;
  };
  const mkA = accF("make", r),
    mdA = mkA ? accF("model", r) : null;
  const svk = c ? svK(c) : "";
  l.useEffect(() => {
    if (!c) return;
    let live = !0;
    const y = Number(c.year),
      k = svK(c);
    (async () => {
      const mx = await owExact("make", "", c.make, 0);
      if (!live) return;
      let du = null;
      if (mx.ok) {
        const dx = await owExact("model", c.make, c.model, y);
        if (!live) return;
        du = dx.ok ? !1 : dx.err ? null : !0;
      } else if (!mx.err) du = !0;
      setOk({ sv: { k: k, mu: !mx.ok && !mx.err, du: du === !0 } });
    })();
    return () => {
      live = !1;
    };
  }, [svk]);
  const ctxK =
    owSq(r.make) +
    "|" +
    owSq(r.model) +
    "|" +
    (yrV(r) || 0) +
    "|" +
    (mkA || "") +
    "|" +
    (mdA || "");
  const recModel = (R, x, gen) => {
    if (mg.current !== gen) return "stale";
    const y = yrV(R) || 0;
    if (x.ok) {
      mdk.current = owSq(R.make);
      setOk({ md: owSq(x.label), du: !1, ym: owSq(R.make), yy: y });
      if (x.label !== R.model) {
        p((f) =>
          owSq(f.model) === owSq(R.model) ? { ...f, model: x.label } : f,
        );
        if (owSq(rr.current.model) === owSq(R.model))
          rr.current = { ...rr.current, model: x.label };
      }
      return "ok";
    }
    if (x.err) return "err";
    if (mdMk() !== owSq(R.make)) {
      mdk.current = owSq(R.make);
      setOk({ md: "", du: !1 });
      p((f) => (owSq(f.model) === owSq(R.model) ? { ...f, model: "" } : f));
      if (owSq(rr.current.model) === owSq(R.model))
        rr.current = { ...rr.current, model: "" };
      return "cleared";
    }
    return "nomatch";
  };
  l.useEffect(() => {
    const gen = ++mg.current;
    if (mkA !== "l" || mdA || !owSq(r.model)) return;
    const R = rr.current,
      y = yrV(R) || 0;
    const tm = setTimeout(() => {
      owExact("model", R.make, R.model, y).then((x) => {
        recModel(R, x, gen);
      });
    }, 200);
    return () => clearTimeout(tm);
  }, [ctxK]);
  const pickMake = (o) => {
    const nk = owSq(o.label);
    rv.current++;
    setOk({ mk: nk, mu: !1 });
    p((f) => ({ ...f, make: o.label }));
    rr.current = { ...rr.current, make: o.label };
    h(!1);
    d(null);
  };
  const notMake = (tx) => {
    const nk = owSq(tx);
    if (owSq(rr.current.make) !== nk) return;
    rv.current++;
    const keep =
      !owSq(rr.current.model) ||
      mdMk() === nk ||
      (okr.current.mk === nk && okr.current.mu);
    if (keep) setOk({ mk: nk, mu: !0 });
    else {
      mdk.current = nk;
      setOk({ mk: nk, mu: !0, md: "", du: !1 });
      p((f) => ({ ...f, make: tx, model: "" }));
      rr.current = { ...rr.current, make: tx, model: "" };
    }
    h(!1);
    d(null);
  };
  const pickModel = (o) => {
    rv.current++;
    mg.current++;
    mdk.current = owSq(rr.current.make);
    setOk({
      md: owSq(o.label),
      du: !1,
      ym: owSq(rr.current.make),
      yy: yrV(rr.current) || 0,
    });
    p((f) => ({ ...f, model: o.label }));
    rr.current = { ...rr.current, model: o.label };
    h(!1);
    d(null);
  };
  const notModel = (tx) => {
    if (owSq(rr.current.model) !== owSq(tx)) return;
    rv.current++;
    mg.current++;
    mdk.current = owSq(rr.current.make);
    setOk({
      md: owSq(tx),
      du: !0,
      ym: owSq(rr.current.make),
      yy: yrV(rr.current) || 0,
    });
    h(!1);
    d(null);
  };
  const owSiTxt = () => t(e, "Your sign-in ended. Nothing was saved. What you typed is kept.", "Su sesión terminó. No se guardó nada. Lo que escribió se conserva.");
  const owGate = async () => {
    const R = rr.current,
      rev = rv.current,
      y = yrV(R),
      chg = () =>
        t(
          e,
          "The form changed. Check it and save again.",
          "El formulario cambió. Revíselo y guarde de nuevo.",
        );
    let m1 = accF("make", R);
    if (!m1) {
      const x = await owExact("make", "", R.make, 0);
      if (rv.current !== rev) return chg();
      if (x.ok) {
        setOk({ mk: owSq(x.label), mu: !1 });
        p((f) => ({ ...f, make: x.label }));
        rr.current = { ...rr.current, make: x.label };
        m1 = "l";
      } else if (x.err) {
        setOk({ rt: !0 });
        if (x.auth) return owSiTxt();
        return x.missing
          ? t(
              e,
              "The make list is not available. Nothing was saved. Try again.",
              "La lista de marcas no está disponible. No se guardó nada. Intente de nuevo.",
            )
          : t(
              e,
              "We could not check the make. Nothing was saved. Try again.",
              "No pudimos revisar la marca. No se guardó nada. Intente de nuevo.",
            );
      } else
        return t(
          e,
          "Pick the make from the list, or choose Not listed - ask admin.",
          "Elija la marca de la lista, o elija No aparece - preguntar al administrador.",
        );
    }
    const R2 = rr.current;
    let m2 = accF("model", R2);
    if (!m2) {
      if (m1 === "u")
        return t(
          e,
          "Pick the model from the list, or choose Not listed - ask admin.",
          "Elija el modelo de la lista, o elija No aparece - preguntar al administrador.",
        );
      const gen = mg.current,
        x = await owExact("model", R2.make, R2.model, y),
        rc = recModel(R2, x, gen);
      if (rv.current !== rev || rc === "stale") return chg();
      if (x.ok) {
        m2 = "l";
      } else if (x.err) {
        setOk({ rt: !0 });
        if (x.auth) return owSiTxt();
        return x.missing
          ? t(
              e,
              "The model list is not available. Nothing was saved. Try again.",
              "La lista de modelos no está disponible. No se guardó nada. Intente de nuevo.",
            )
          : t(
              e,
              "We could not check the model. Nothing was saved. Try again.",
              "No pudimos revisar el modelo. No se guardó nada. Intente de nuevo.",
            );
      } else
        return t(
          e,
          "Pick the model from the list, or choose Not listed - ask admin.",
          "Elija el modelo de la lista, o elija No aparece - preguntar al administrador.",
        );
    }
    const R3 = rr.current;
    if (!accF("make", R3) || !accF("model", R3))
      return t(
        e,
        "Check the make and model and save again.",
        "Revise la marca y el modelo y guarde de nuevo.",
      );
    return null;
  };
  async function _(s) {
    if ((s == null || s.preventDefault(), i)) return;
    if (owUnk) return;
    if (!o) return (I(r), u(F("/rides/vehicle", "save-car")));
    const n = Number(r.year);
    if (![r.make, r.model, r.colour, r.plate].every((f) => f.trim()))
      return d(t(e, "Fill in every field.", "Complete todos los campos."));
    if (!owAcF && !(c && c.ac_confirmed_at))
      return d(t(e, "Confirm that your car has air conditioning.", "Confirme que su carro tiene aire acondicionado."));
    if (!Number.isInteger(n) || n < 1980 || n > A)
      return d(
        t(
          e,
          "Enter a year between 1980 and next year.",
          "Escriba un año entre 1980 y el próximo año.",
        ),
      );
    if (!/^[A-Z0-9-]{2,12}$/.test(O(r.plate)))
      return d(
        t(
          e,
          "Use 2 to 12 letters or numbers for the plate.",
          "La placa debe tener de 2 a 12 letras o números.",
        ),
      );
    if (svIn.current) return;
    svIn.current = !0;
    (v(!0), d(null), setOk({ rt: !1 }));
    try {
      const gm = await owGate();
      if (gm) {
        d(gm);
        return;
      }
      const sv = await owSaveCar(
        o,
        {
          year: n,
          make: rr.current.make,
          model: rr.current.model,
          colour: r.colour,
          plate: r.plate,
          serviceType: "private",
          ac: true,
        },
        c && c.id ? c : null,
      );
      if (sv.t === "exists" || sv.t === "other") {
        /* a car is already saved on this account (it appeared in another place): show that car, write nothing over it */
        owOther(sv.row);
        setOWN(
          t(
            e,
            "A car is already saved on your account. Nothing was changed. This is its current summary.",
            "Ya hay un carro guardado en su cuenta. No se cambió nada. Este es su resumen actual.",
          ),
        );
        return;
      }
      if (sv.t === "newer") {
        svHold.current = false;
        owOther(sv.row);
        setOWN(
          t(
            e,
            "This car changed, or your change did not go through. Nothing was overwritten. This is its current summary.",
            "Este carro cambió, o su cambio no se aplicó. No se sobrescribió nada. Este es su resumen actual.",
          ),
        );
        return;
      }
      if (sv.t === "unconfirmed") {
        /* the write may have gone through but the owner's row could not be read: hold every write behind a read-only "Check again" */
        rmT.current = sv.id || (c && c.id) || null;
        owSvAt.current = sv.att || null;
        svHold.current = true;
        owRMK("unknown");
        setRME(owSvUnkTxt());
        return;
      }
      if (sv.t === "gone" || sv.t === "absent") {
        owGone();
        setOWN(
          t(
            e,
            "That car was removed in another place. Nothing was saved. Add your car again.",
            "Ese carro se quitó en otro lugar. No se guardó nada. Agregue su carro de nuevo.",
          ),
        );
        return;
      }
      svHold.current = false;
      G("driver");
      const f2 = sv.row;
      if (!f2) throw new Error("no row");
      (m(f2), p(k(owOver(f2, OWA.s))), h(!0), I(null), setOWED(!1), setOWN(null));
    } catch (x9) {
      d(
        owLockWord(e, x9) || t(
          e,
          "That did not save. Try again.",
          "No se guardó. Intente de nuevo.",
        ),
      );
    } finally {
      svIn.current = !1;
      v(!1);
    }
  }
  const owStillTxt = () =>
    t(
      e,
      "We could not remove your car. Your car is still saved. Try again.",
      "No pudimos quitar su carro. Su carro sigue guardado. Intente de nuevo.",
    );
  const owSvUnkTxt = () =>
    t(
      e,
      "We could not confirm whether your car was saved. Check again before you try anything else.",
      "No pudimos confirmar si su carro se guardó. Revise de nuevo antes de intentar otra cosa.",
    );
  const owUnkTxt = () =>
    t(
      e,
      "We could not confirm whether your car was removed. Check again before you try anything else.",
      "No pudimos confirmar si su carro se quitó. Revise de nuevo antes de intentar otra cosa.",
    );
  /* RMK: null | "present" (the server says the car is still saved) | "unknown" (we could not tell). Only "unknown" blocks other writes. */
  const owRMK = (kind) => {
    setRMK(kind);
    owRmSet(kind === "unknown" ? o : null, kind === "unknown" ? rmT.current : null);
  };
  const owGone = () => (m(null), p(C), y(!1), h(!1), setRME(null), owRMK(null));
  /* the server shows a DIFFERENT car than the one we tried to remove: the removed car is gone, and this is a new car */
  const owOther = (cur) => (m(cur), p(k(cur)), y(!1), h(!1), setOWED(!1), d(null), setRME(null), owRMK(null));
  async function P() {
    const tid = c && c.id;
    if (!o || !tid || rmR.current) return;
    rmR.current = !0;
    rmT.current = tid;
    (v(!0), setRME(null), owRMK(null), setOWN(null));
    try {
      let n = -1,
        okD = !0;
      try {
        n = await owDelCar(o, tid);
      } catch {
        okD = !1;
      }
      /* the owner's row is ALWAYS read back, whatever the delete said (receipt, zero rows, error or a held reply): only a confirmed
         absence may show Add; a different car on the account is shown as that car; a failed read keeps the write lock */
      let st = "unknown",
        cur = null;
      try {
        cur = await E(o);
        st = !cur ? "missing" : cur.id === tid ? "present" : "other";
      } catch {}
      if (st === "missing") owGone();
      else if (st === "other") {
        owOther(cur);
        setOWN(
          t(
            e,
            "Your car was removed, and a different car is saved on your account now. This is its current summary.",
            "Su carro se quitó, y ahora hay un carro distinto guardado en su cuenta. Este es su resumen actual.",
          ),
        );
      } else if (st === "present") (owRMK("present"), setRME(owStillTxt()));
      else (owRMK("unknown"), setRME(owUnkTxt()));
    } finally {
      rmR.current = !1;
      v(!1);
    }
  }
  /* read-only: never deletes, only looks. It checks for the exact car the removal was about. */
  async function PC() {
    if (!o || rmR.current) return;
    rmR.current = !0;
    v(!0);
    try {
      const tid = rmT.current || (c && c.id);
      let cur;
      const sh = svHold.current;
      try {
        cur = await E(o);
      } catch {
        owRMK("unknown");
        setRME(sh ? owSvUnkTxt() : owUnkTxt());
        return;
      }
      const at = sh ? owSvAt.current : null;
      if (sh) owSvAt.current = null;
      const fm = (x, f) =>
        !!(x && f && x.year === f.year && x.make === f.make && x.model === f.model && x.colour === f.colour && x.plate === f.plate && x.service_type === f.service_type);
      /* confirmed only when the row is exactly what the attempt says: a positive receipt on the same id, or every normalized field on the
         same id (edit) / on the row now there (add). A lost add without an id never confirms an arbitrary row. */
      const okAt = !at || (at.rc === "pos" ? !!cur && !!at.id && cur.id === at.id : at.kind === "edit" ? !!cur && cur.id === at.id && fm(cur, at.fields) : fm(cur, at.fields));
      if (!cur) (svHold.current = false, owGone());
      else if (sh && !okAt) {
        svHold.current = false;
        owOther(cur);
        setOWN(
          at.id && cur.id === at.id
            ? t(
                e,
                "This car changed, or your change did not go through. Nothing was overwritten. This is its current summary.",
                "Este carro cambió, o su cambio no se aplicó. No se sobrescribió nada. Este es su resumen actual.",
              )
            : t(
                e,
                "A different car is saved on your account. Nothing was changed. This is its current summary.",
                "Hay un carro distinto guardado en su cuenta. No se cambió nada. Este es su resumen actual.",
              ),
        );
      } else if (tid && cur.id !== tid) {
        svHold.current = false;
        owOther(cur);
        setOWN(
          sh
            ? t(
                e,
                "A different car is saved on your account. Nothing was changed. This is its current summary.",
                "Hay un carro distinto guardado en su cuenta. No se cambió nada. Este es su resumen actual.",
              )
            : t(
                e,
                "Your car was removed, and a different car is saved on your account now. This is its current summary.",
                "Su carro se quitó, y ahora hay un carro distinto guardado en su cuenta. Este es su resumen actual.",
              ),
        );
      } else if (sh) {
        /* the same car is there: the save is confirmed */
        svHold.current = false;
        owRMK(null);
        setRME(null);
        G("driver");
        (m(cur), p(k(cur)), h(!0), I(null), setOWED(!1), setOWN(null));
      } else (owRMK("present"), setRME(owStillTxt()));
    } finally {
      rmR.current = !1;
      v(!1);
    }
  }
  const owUnk = RMK === "unknown";
  // color1: the map car is drawn in the car's colour, so offer the ten colours we can draw as one-tap picks. Typing any other colour still works (it draws white).
  const OW_COLS = [["white", "White", "Blanco", "#f4f4f5"], ["black", "Black", "Negro", "#16171b"], ["silver", "Silver", "Plata", "#b9bdc3"], ["darkgray", "Gray", "Gris", "#4c4e55"], ["tan", "Beige", "Beige", "#c7a879"], ["brown", "Brown", "Café", "#684228"], ["blue", "Blue", "Azul", "#1c48a0"], ["red", "Red", "Rojo", "#a8181e"], ["yellow", "Yellow", "Amarillo", "#ebba14"], ["green", "Green", "Verde", "#1a663e"]];
  const owColKey = (x) => { const y = String(x || "").trim().toLowerCase(); const m = OW_COLS.find((q) => q[1].toLowerCase() === y || q[2].toLowerCase() === y); return m ? m[0] : ""; };
  const b = (s, n, f = {}) =>
    a.jsxs("div", {
      className: "min-w-0",
      children: [
        a.jsx("label", {
          htmlFor: `ride-${s}`,
          className: "mb-1.5 block text-[14px] font-semibold opacity-70",
          children: n,
        }),
        a.jsx("input", {
          id: `ride-${s}`,
          className: "input w-full text-base",
          value: r[s],
          onChange: (R) => L(s, R.target.value),
          ...f,
        }),
      ],
    });
  /* home3: may this member use the online switch yet? Only an application that is plainly not in says no; the server still decides. */
  const owUn = APP && typeof APP === "object"
    ? APP.active ? null : ["submitted", "edit_requested"].includes(APP.status) ? "review" : "draft"
    : c === null
      ? "draft"
      : c === void 0
        ? LE
          ? null
          : "wait"
        : cR && cR.verified_at
          ? null
          : APP === void 0
            ? "wait"
            : typeof APP !== "object" || !APP || APP.approved_at || ["submitted", "edit_requested", "approved"].includes(APP.status)
              ? null
              : "draft";
  /* appr1: approved. Nothing of the application is left; the car opens only while it is being changed. */
  const AM = !!o && owActive(), CH = AM && owChanging(), LD = AM ? owLicDue() : null, licOpen = AM && (rnw || (LD && LD.st !== "approved")), CC = CH && (chC || !licOpen || !!OWA.s.draft); /* CC: the car is being changed; a new license alone leaves the car as it is */
  /* go1 (Lee, 24 Dec): the dashboard is the approved driver's page. The long page opens only to change the car or the license. */
  const owS = OWA.s, owPend = AM && (!!owS.draft || !!owS.editing || (LD && LD.st !== "approved")),
    owLicCard = () => AM && LD && LD.due && !licOpen ? a.jsxs("section", { "data-ow": "ride-lic-renew", className: "card mt-4 !p-4", children: [
          a.jsx("h2", { className: "text-[16px] font-extrabold leading-tight", children: LD.out ? t(e, "Your license has expired", "Su licencia venció") : LD.days < 1 ? t(e, "Your license expires today", "Su licencia vence hoy") : t(e, "Your license expires in " + LD.days + (LD.days === 1 ? " day" : " days"), "Su licencia vence en " + LD.days + (LD.days === 1 ? " día" : " días")) }),
          a.jsx("p", { className: "mt-1 text-[14px] leading-snug", children: LD.out ? t(e, "Send the new one to go online again.", "Envíe la nueva para volver a conectarse.") : t(e, "Send the new one before that day to keep driving.", "Envíe la nueva antes de ese día para seguir conduciendo.") }),
          a.jsx("button", { type: "button", "data-ow": "ride-lic-renew-go", disabled: chB, onClick: () => void owChange("lic"), className: "btn-primary mt-3 min-h-[46px] w-full disabled:opacity-50", children: t(e, "Send new license", "Enviar licencia nueva") })] }, "ow-lr") : null,
    owDash = AM && c && !LE && (owV ? owV === "dash" : !(chC || rnw)) ? (x) => a.jsx(OWDASH, {
      ...x, lang: e, uid: o, onCar: () => { setOwV("car"); window.scrollTo(0, 0); }, car: OWNM(c), look: { cls: c.vehicle_class, col: c.colour },
      ok: !!LD && !LD.out && LD.st === "approved",
      notices: [
        LD && LD.due && !licOpen ? { k: "lic", t: LD.out ? t(e, "Your license has expired", "Su licencia venció") : LD.days < 1 ? t(e, "Your license expires today", "Su licencia vence hoy") : t(e, "License expires in " + LD.days + (LD.days === 1 ? " day" : " days"), "Su licencia vence en " + LD.days + (LD.days === 1 ? " día" : " días")) } : null,
        LD && LD.st !== "approved" ? { k: "licr", t: t(e, "Your new license is in review", "Su licencia nueva está en revisión") } : null,
        owS.editing ? { k: "ed", t: t(e, "Finish your car change", "Termine el cambio de su carro"), go: () => setOwV("car") } : owS.draft ? { k: "ed", t: t(e, "Your car change is in review", "El cambio de su carro está en revisión"), go: () => setOwV("car") } : null,
      ].filter(Boolean),
      okNode: a.jsxs(a.Fragment, { children: [a.jsx(OwAppStatus, { e: e, rn: licOpen && !CC, me: null }), owLicCard(), a.jsx(OwApprovals, { e: e, bg: a.jsx(OWBGC, { e: e, o: o, res: !0, am: !0 }) })] }),
      carNode: a.jsx(OwCarNow, { e: e, c: c, name: OWNM(c), type: owTyN(e, c), busy: chB, err: chE, onChange: (k) => void owChange(k) }),
      payNode: a.jsx(OwPayout, { e: e }),
    }) : null;
  /* dash2 (Lee, 24 Dec 13:06): My car is its own screen: the car and the way to change it, nothing else.
     The rest of the long page stays loaded but out of sight, so sending a change works exactly as before. */
  const CARM = AM && !!c && owV === "car", owHid = (x, k) => (x ? a.jsx("div", { style: { display: CARM ? "none" : "contents" }, children: x }, k) : x),
    owSeen = (() => { try { return !!o && localStorage.getItem("ow-dash-seen") === o; } catch (x) { return !1; } })(),
    /* coming back to the dashboard: wait on a quiet outline until the car is read, never flash the long page */
    owBoot = !!o && !owV && !owDash && !LE && !owBT && !(chC || rnw) && ((AM && c === void 0) || (!owHas() && owSeen));
  if (owDash && o) try { localStorage.getItem("ow-dash-seen") !== o && localStorage.setItem("ow-dash-seen", o); } catch (x) {}
  const OWBOOT = a.jsxs("div", { "data-ow": "dash-boot", "aria-busy": "true", children: [a.jsx("style", { children: ".ow-boot{position:fixed;inset:0;z-index:5;background:#E6E5E1}.dark .ow-boot{background:#0E1014}.ow-boot>div{position:absolute;left:0;right:0;bottom:0;top:32%;border-radius:28px 28px 0 0;padding:34px 16px 0;background:#F4F4F2;box-shadow:0 -10px 30px -18px rgba(0,0,0,.35)}.dark .ow-boot>div{background:#17191E}" }), a.jsx("div", { className: "ow-boot", children: a.jsxs("div", { children: [a.jsx("div", { className: "ow-shimmer", style: { height: 40, width: "42%", borderRadius: 14 } }), a.jsx("div", { className: "ow-shimmer", style: { height: 58, marginTop: 16, borderRadius: 22 } }), a.jsx("div", { className: "ow-shimmer", style: { height: 96, marginTop: 12, borderRadius: 24 } })] }) })] }, "ow-boot");
  async function owChange(k) {
    if (chL.current) return;
    chL.current = !0; setChB(!0); setChE(null);
    let ok = !1;
    try { await owAppOpen(!0); ok = !0; } catch { const s = await owAppRead(); ok = !!s && typeof s === "object" && !!s.editing; }
    chL.current = !1; setChB(!1);
    if (!ok) return setChE(t(e, "That did not work. Try again.", "No funcionó. Intente de nuevo."));
    setChC(k !== "lic"); setOwV(k === "lic" ? "full" : "car");
    if (k === "lic") { setRnw(!0); return owStepsGo(['[data-ow="ride-licence"]']); }
    if (k === "car" && c) (p(owK(c)), setOWED(!0), d(null), h(!1));
    owStepsGo(k === "seats" ? ['[data-ow="ride-seats-box"]', '[data-k="cd"]'] : ['[data-k="cd"]']);
  }
  const owBody = (w0) => a.jsxs(a.Fragment, { children: [
        /* fix1 (Lee, 24 Dec 12:19): an application starts with its title and what happens next, not with the online switch */
        !AM && a.jsx(D, { className: "mt-1", children: t(e, "Driver profile setup", "Configuración del perfil de conductor") }),
        !AM && !(APP && ["submitted", "edit_requested", "edit_granted", "declined"].includes(APP.status)) &&
          a.jsx("p", { "data-ow": "ride-app-intro", className: "text-[15px] leading-snug", style: { opacity: 0.82 }, children: t(e, "Complete this application to become a OneRide driver. We review every application, normally in less than 48 hours.", "Complete esta solicitud para ser conductor de OneRide. Revisamos cada solicitud, normalmente en menos de 48 horas.") }),
        o && a.jsx(OwAppStatus, { e: e, rn: licOpen && !CC, me: a.jsx(LK, { to: PP("oneride", "/profile"), "data-ow": "ride-my-profile", className: "ow-tap text-[15px] font-bold", style: { marginTop: 14, minHeight: 46, display: "flex", alignItems: "center", justifyContent: "center", borderRadius: 14, background: "rgba(255,255,255,.2)", color: "#fff" }, children: t(e, "My profile", "Mi perfil") }) }, "ow-app-st"),
        owHid(AM && a.jsx(OwApprovals, { e: e, bg: a.jsx(OWBGC, { e: e, o: o, res: !0, am: !0 }) }, "ow-okd"), "h-okd"), owHid(owLicCard(), "h-lic"),
        owHid(licOpen && a.jsx(OwSec, { keys: ["lic"], head: a.jsx(OwStep, { e: e, n: "lic", k: "lic", en: "New license", es: "Licencia nueva" }), children: a.jsx(OWLIC, { e: e, o: o, nv: owHas(), co: g, renew: !0, rv: OWA.s.status === "submitted" }, "ren" + o) }, "ow-lic-new"), "h-licn"),
        !o && a.jsx(OwSignedOut, { e: e }),
        owHid(o && a.jsx(OwStepsTop, { e: e, o: o, c: c, ask: () => u(F("/rides/vehicle", "save-car")) }), "h-steps"),
        o && a.jsx("style", { children: OWSTEP_CSS }),
        /* drv5 (Lee): photo and description belong to the profile, not here. Shown only to a driver who has no photo yet, because passengers need one. */
        o && noMe && !AM &&
          a.jsx(OwSec, { keys: ["me"], head: a.jsx(OwStep, { e: e, n: "me", k: "me", en: "Your photo", es: "Su foto" }), children: a.jsx(OwLock, { on: lkd, children: a.jsx(
            "div",
            {
              className: "mt-2",
              children: a.jsx(OWME, {
                uid: o,
                onState: (v) => owSS("me", v),
                placeholder: t(e, "E.g. I drive a clean, cool car in Medellín. Airport and city trips.", "P. ej. Manejo un carro limpio y fresco en Medellín. Viajes al aeropuerto y por la ciudad."),
              }),
            },
            "ow-me" + o,
          ) }) }, "ow-me-s"),
        o && !AM && a.jsx(OwGetApproved, { e: e, o: o, co: g, locked: lkd }, "ow-ga"),
        owUnk && !w && (c || svHold.current)
          ? a.jsxs("div", {
              role: "alert",
              "data-ow": "ride-remove-unresolved",
              className: "card mt-4 !p-4",
              children: [
                a.jsx("p", {
                  className: "text-[13.5px] font-semibold leading-snug",
                  children: RME,
                }),
                a.jsx("button", {
                  type: "button",
                  disabled: i,
                  onClick: PC,
                  "data-ow": "ride-remove-check-top",
                  className: "ow-tap ow-edge mt-3 min-h-[44px] w-full rounded-xl border text-[14px] font-bold disabled:opacity-50",
                  children: t(e, "Check again", "Revisar de nuevo"),
                }),
              ],
            })
          : null,
        OWN && c !== void 0
          ? a.jsx("p", {
              role: "status",
              "data-ow": "ride-car-note",
              className: "card mt-4 !p-4 text-[13.5px] font-semibold leading-snug",
              children: OWN,
            })
          : null,
        a.jsx(OwSec, { keys: ["cd", "ac", "seats"], head: o && !CARM ? a.jsx(OwStep, { e: e, n: 2, k: "cd", en: "Your car", es: "Su carro" }) : null, children: [a.jsx(l.Fragment, { children: w0 }, "ow-city"), AM && !CC ? (c ? a.jsx(OwCarNow, { e: e, c: c, name: OWNM(c), type: owTyN(e, c), busy: chB, err: chE, onChange: (k) => void owChange(k) }, "ow-now") : c === void 0 ? a.jsx("div", { className: "card ow-shimmer mt-4 h-40" }, "ow-now-l") : null) : a.jsx(OwLock, { on: lkd, children: [
        !o
          ? null
          : c === void 0
          ? LE
            ? a.jsxs("div", {
                role: "alert",
                "data-ow": "ride-car-load-err",
                className: "card mt-4 !p-4",
                children: [
                  a.jsx("p", {
                    className: "text-[13.5px] font-semibold leading-snug",
                    children: t(
                      e,
                      "We could not load your car. Nothing was changed. Try again.",
                      "No pudimos cargar su carro. No se cambió nada. Intente de nuevo.",
                    ),
                  }),
                  a.jsx("button", {
                    type: "button",
                    onClick: () => (setLE(0), setOWLK((q) => q + 1)),
                    className: "btn-primary mt-3 block w-full text-center",
                    children: t(e, "Try again", "Intentar de nuevo"),
                  }),
                ],
              })
            : a.jsx("div", { className: "card ow-shimmer mt-4 h-72" })
          : c && !OWED
            ? a.jsxs(a.Fragment, {
                children: [
                  a.jsx(OwAcPrompt, { e: e, c: c, o: o, onOk: (x) => m((q) => (q ? { ...q, ac_confirmed_at: x } : q)) }, "ac|" + c.id),
                  a.jsx(OwSummary, {
                e: e,
                c: c,
                MK: MK,
                N: N,
                locked: owUnk,
                reqSlot: owUnk
                  ? a.jsx("div", { inert: "", "aria-disabled": "true", "data-ow": "ride-req-locked", style: { opacity: 0.5 }, children: a.jsx(OwReq, { e: e, c: c, o: o, inline: !0 }, o + "|" + c.id) })
                  : a.jsx(OwReq, { e: e, c: c, o: o, inline: !0 }, o + "|" + c.id),
                onEdit: () => {
                  if (owUnk) return;
                  (p(k(c)), setOWED(!0), d(null), h(!1));
                },
              }),
                ],
              })
            : a.jsxs("form", {
              onSubmit: _,
              className: "card mt-4 !p-4",
              children: [
                c &&
                  a.jsx("p", {
                    className: "mb-3",
                    children: c.verified_at
                      ? a.jsx("span", {
                          className:
                            "rounded-full bg-teal/15 px-2 py-0.5 text-[10.5px] font-bold uppercase tracking-wide text-teal-deep dark:text-teal",
                          children: t(e, "Verified", "Verificado"),
                        })
                      : a.jsx("span", {
                          className: "text-[12.5px] font-semibold opacity-60",
                          children: t(
                            e,
                            "Not verified yet",
                            "Aún sin verificar",
                          ),
                        }),
                  }),
                a.jsxs("fieldset", {
                  disabled: i || owUnk,
                  className: "min-w-0 space-y-4 disabled:opacity-60",
                  children: [
                    a.jsx("p", {
                      "data-ow": "ride-car-howto",
                      className: "text-[13.5px] leading-snug opacity-75",
                      children: t(
                        e,
                        "Add your car's details.",
                        "Escriba los datos de su carro.",
                      ),
                    }),
                    b("year", t(e, "Year", "Año"), {
                      inputMode: "numeric",
                      maxLength: 4,
                      autoComplete: "off",
                      placeholder: t(e, "E.g. ", "Ej. ") + (A - 3),
                    }),
                    a.jsx(OwPick, {
                      e: e,
                      id: "ride-make",
                      label: t(e, "Make", "Marca"),
                      value: r.make,
                      placeholder: t(e, "E.g. Toyota", "Ej. Toyota"),
                      accepted: !!mkA,
                      unlisted: mkA === "u",
                      kindKey: "make",
                      loadFn: (q) => owPickLoad("make", "", 0, q),
                      onText: (v) => L("make", v),
                      onPick: pickMake,
                      onNot: notMake,
                      needMsg: t(
                        e,
                        "Pick from the list, or choose Not listed - ask admin.",
                        "Elija de la lista, o elija No aparece - preguntar al administrador.",
                      ),
                    }),
                    a.jsx(OwPick, {
                      e: e,
                      id: "ride-model",
                      label: t(e, "Model", "Modelo"),
                      value: r.model,
                      placeholder: mkA
                        ? t(e, "E.g. Corolla", "Ej. Corolla")
                        : t(e, "Pick the make first", "Primero elija la marca"),
                      disabled: !mkA,
                      accepted: !!mdA,
                      unlisted: mdA === "u",
                      kindKey:
                        "model|" +
                        owSq(r.make) +
                        "|" +
                        (yrV(r) || 0) +
                        "|" +
                        (mkA === "u" ? "u" : "l"),
                      loadFn: (q) =>
                        mkA === "u"
                          ? Promise.resolve({ items: [] })
                          : owPickLoad("model", r.make, yrV(r), q),
                      onText: (v) => L("model", v),
                      onPick: pickModel,
                      onNot: notModel,
                      needMsg: t(
                        e,
                        "Pick from the list, or choose Not listed - ask admin.",
                        "Elija de la lista, o elija No aparece - preguntar al administrador.",
                      ),
                    }),
                    a.jsxs("div", {
                      className: "min-w-0",
                      children: [
                        b("colour", t(e, "Color", "Color"), {
                          maxLength: 30,
                          autoComplete: "off",
                          placeholder: t(e, "E.g. White", "Ej. Blanco"),
                        }),
                        a.jsx("div", {
                          "data-ow": "ride-colour-picks",
                          role: "group",
                          "aria-label": t(e, "Pick a color", "Elija un color"),
                          className: "mt-2 flex gap-2 overflow-x-auto whitespace-nowrap pb-1",
                          children: OW_COLS.map((q) =>
                            a.jsxs("button", {
                              type: "button",
                              "data-ow": "ride-colour-pick",
                              "data-c": q[0],
                              "aria-pressed": owColKey(r.colour) === q[0],
                              onClick: () => L("colour", t(e, q[1], q[2])),
                              className: "ow-tap ow-edge inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-full border px-3 text-[14px] font-semibold",
                              style: owColKey(r.colour) === q[0] ? { borderColor: "#0d9488", boxShadow: "0 0 0 2px rgba(20,184,166,.35)" } : void 0,
                              children: [a.jsx("span", { "aria-hidden": "true", style: { width: 18, height: 18, borderRadius: 9, flex: "none", background: q[3], border: "1px solid rgba(128,128,128,.6)" } }), t(e, q[1], q[2])],
                            }, q[0]),
                          ),
                        }),
                      ],
                    }),
                    a.jsx(OwType, {
                      e: e,
                      r: {
                        ...r,
                        make: mkA ? r.make : "",
                        model: mdA ? r.model : "",
                      },
                      MK: MK,
                      c: c,
                    }),
                    a.jsxs("div", {
                      children: [
                        b("plate", t(e, "Plate", "Placa"), {
                          maxLength: 14,
                          autoComplete: "off",
                          autoCapitalize: "characters",
                          placeholder: t(e, "E.g. ABC123", "Ej. ABC123"),
                          className: "input w-full text-base " + (r.plate ? "uppercase tracking-wider" : ""),
                        }),
                        a.jsx("p", {
                          className:
                            "mt-1.5 text-[12.5px] leading-snug opacity-60",
                          children: t(
                            e,
                            "Only you can see the plate. A passenger sees it once you accept their ride.",
                            "Solo usted ve la placa. Un pasajero la ve cuando usted acepta su viaje.",
                          ),
                        }),
                      ],
                    }),
                    a.jsx(OwAcBox, { e: e, checked: owAcF || !!(c && c.ac_confirmed_at), locked: !!(c && c.ac_confirmed_at), onChange: setOwAcF }),
                    x &&
                      a.jsxs("div", {
                        children: [
                          a.jsx("p", {
                            role: "alert",
                            className:
                              "text-sm font-bold text-rose-600 dark:text-rose-300",
                            children: x,
                          }),
                          x === owSiTxt()
                            ? a.jsx("a", { href: OWSI, "data-ow": "ride-save-signin", className: "btn-primary mt-2 flex min-h-[44px] w-full items-center justify-center", children: t(e, "Sign in", "Ingresar") })
                            : okm.rt
                            ? a.jsx("button", {
                                type: "button",
                                "data-ow": "ride-pick-retry",
                                onClick: () => _(),
                                className:
                                  "ow-tap mt-2 min-h-11 rounded-xl border px-4 text-[14px] font-bold",
                                children: t(e, "Try again", "Reintentar"),
                              })
                            : null,
                        ],
                      }),
                    a.jsx("button", {
                      type: "submit",
                      "aria-busy": i,
                      className: "btn-primary w-full disabled:opacity-50",
                      children: i
                        ? t(e, "Saving…", "Guardando…")
                        : t(e, "Save car", "Guardar carro"),
                    }),
                    c &&
                      a.jsx("button", {
                        type: "button",
                        "data-ow": "ride-car-edit-cancel",
                        onClick: () => {
                          (p(k(c)), setOWED(!1), d(null), h(!1));
                        },
                        className: "ow-tap ow-edge min-h-[44px] w-full rounded-xl border text-[14px] font-bold",
                        children: t(e, "Cancel", "Cancelar"),
                      }),
                  ],
                }),
              ],
            }),
        c && OWED && a.jsx("div", owUnk ? { inert: "", "aria-disabled": "true", "data-ow": "ride-req-locked", style: { opacity: 0.5 }, children: a.jsx(OwReq, { e: e, c: c, o: o }, o + "|" + c.id) } : { children: a.jsx(OwReq, { e: e, c: c, o: o }, o + "|" + c.id) }, "ow-req"),
        ] }, "ow-car-lk")] }, "ow-cd-s"),
        c && (!AM || CC) && c.owDraft && c.verified_at && !nph && a.jsx("button", { type: "button", "data-ow": "ride-photos-new", onClick: () => setNph(!0), className: "ow-tap ow-edge mt-4 min-h-[44px] w-full rounded-xl border text-[14.5px] font-bold", children: t(e, "Change car photos", "Cambiar fotos del carro") }, "ow-ph-new"),
        c && (!AM || CC) &&
          (!c.verified_at || (c.owDraft && (nph || c.owPhotos))) &&
          a.jsx("div", {
            "data-ow": "ride-step2-wrap",
            children: a.jsx(OwSec, { keys: ["car"], head: a.jsx(OwStep, { e: e, n: "photos", k: "car", en: "Car photos", es: "Fotos del carro" }), children: a.jsx(OwLock, { on: lkd, children:
              a.jsx(ee, {
                key: "ee" + c.id + (c.owDraft ? "d" : ""),
                locked: lkd,
                held: owUnk,
                car: c,
                lang: e,
                onApproved: () =>
                  o &&
                  void E(o).then((s) => {
                    s && (m(s), p(k(s)));
                  }),
              }) }) }),
          }),
        o && a.jsx("div", { style: AM ? { display: "none" } : void 0, "aria-hidden": AM ? "true" : void 0, children: a.jsx(OwSec, { keys: ["hist"], head: a.jsx(OwStep, { e: e, n: 3, k: "hist", en: "Ride history", es: "Historial de viajes" }), children: a.jsx(OwLock, { on: lkd, children: a.jsx(OwHist, { e: e, o: o, c: c, locked: owUnk }) }) }) }, "ow-hist-s"),
        owHid(c && a.jsx(OwPayout, { e: e }), "h-pay"),
        c && a.jsx(OwHoldBox, { locked: owUnk, children: a.jsx(OwApply, { e: e, c: c, uid: o }) }, "ow-apply"),
        o && (!AM || CH) && a.jsx(OwDone, { e: e, c: c, uid: o, locked: owUnk }, "ow-done"),
        c &&
          !w &&
          !lkd && !AM &&
          a.jsx("button", {
            type: "button",
            onClick: () => y(!0),
            className:
              "ow-tap mt-3 w-full rounded-xl border border-rose-500/50 py-3 text-[14px] font-bold text-rose-600 dark:text-rose-300",
            children: t(e, "Remove car", "Quitar carro"),
          }),
        c &&
          w &&
          !lkd &&
          a.jsxs("div", {
            className: "card mt-3 !p-4",
            children: [
              a.jsx("p", {
                className: "text-[13.5px] leading-snug",
                children: t(
                  e,
                  "Remove your " +
                    OWNM(c) +
                    (c.plate ? " (plate " + c.plate + ")" : "") +
                    "? Passengers will no longer see you as a driver.",
                  "¿Quitar su " +
                    OWNM(c) +
                    (c.plate ? " (placa " + c.plate + ")" : "") +
                    "? Los pasajeros ya no lo verán como conductor.",
                ),
              }),
              a.jsxs("div", {
                className: "mt-3 grid grid-cols-2 gap-2",
                children: [
                  a.jsx("button", {
                    type: "button",
                    disabled: i,
                    onClick: () => (owUnk ? y(!1) : (setRME(null), owRMK(null), y(!1))),
                    className:
                      "ow-tap ow-edge rounded-xl border py-3 text-[14px] font-bold",
                    children: t(e, "Keep", "Conservar"),
                  }),
                  a.jsx("button", {
                    type: "button",
                    disabled: i,
                    onClick: RMK === "unknown" ? PC : P,
                    "data-ow": RMK === "unknown" ? "ride-remove-check" : "ride-remove-go",
                    className:
                      RMK === "unknown"
                        ? "ow-tap ow-edge rounded-xl border py-3 text-[14px] font-bold disabled:opacity-50"
                        : "ow-tap rounded-xl bg-rose-600 py-3 text-[14px] font-bold text-white disabled:opacity-50",
                    children:
                      RMK === "unknown"
                        ? t(e, "Check again", "Revisar de nuevo")
                        : RME
                          ? t(e, "Try again", "Intentar de nuevo")
                          : t(e, "Remove", "Quitar"),
                  }),
                ],
              }),
              RME &&
                a.jsx("p", {
                  role: "alert",
                  "data-ow": "ride-remove-err",
                  className:
                    "mt-3 text-[13px] font-semibold text-rose-600 dark:text-rose-300",
                  children: RME,
                }),
            ],
          }),
      ] });
  return (
    B(
      "save-car",
      () => {
        S() && _();
      },
      c !== void 0,
    ),
    a.jsxs("div", {
      className: "pb-10",
      children: [
        o && !AM && !owBoot && !LE ? a.jsx(OWSIDE, { lang: e, side: "driver", uid: o, flat: !0 }) : null,
        owDash ? null : j,
        AM && !owDash && !owBoot ? a.jsxs("button", { type: "button", "data-ow": "ride-to-dash", onClick: () => { setOwV("dash"); window.scrollTo(0, 0); }, className: "ow-tap mb-1 text-[15px] font-bold", style: { display: "inline-flex", alignItems: "center", gap: 6, minHeight: 48 }, children: [a.jsx("svg", { width: 20, height: 20, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2.4, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": !0, children: a.jsx("path", { d: "M15 6l-6 6 6 6" }) }), CARM ? t(e, "Back", "Atrás") : t(e, "My rides", "Mis viajes")] })
          : null,
        CARM ? a.jsxs(l.Fragment, { children: [a.jsx("style", { children: "[data-ow=ride-main][data-view=car] [data-ow=ride-app-status][data-state=approved]{display:none!important}" }), a.jsx(D, { className: "mt-1", children: t(e, "My car", "Mi carro") })] }, "car-h") : null, owBoot ? OWBOOT : null, a.jsx("div", { "data-ow": "ride-main", "data-view": CARM ? "car" : owDash ? "dash" : "full", style: owBoot ? { display: "none" } : void 0, children: o ? a.jsx(OWDTOP, { lang: e, userId: o, un: owUn, car: !!cR, dash: owDash, bare: CARM, children: owBody }) : owBody(null) }, "ow-main"),
      ],
    })
  );
}
const OWE = (m) => {
  const r = new Error(m);
  r.ow = 1;
  return r;
};
const OWPL = [
  ["uber", "Uber"],
  ["didi", "DiDi"],
  ["rappi", "Rappi"],
  ["indrive", "inDrive"],
];
const OWDH_WHY = {
  not_platform: [
    "That screen isn't from this app. Send the right two screens.",
    "Esa pantalla no es de esta app. Envíe las dos pantallas correctas.",
  ],
  same_screen: [
    "Both pictures are the same screen. Send one account screen and one rating screen.",
    "Las dos fotos son la misma pantalla. Envíe una de su cuenta y una de su calificación.",
  ],
  public_page: [
    "The account screen must be your private account page, not a public page.",
    "La pantalla de cuenta debe ser su página privada, no una pública.",
  ],
  upload_missing: [
    "A picture didn't finish uploading. Try again.",
    "Una foto no terminó de subir. Intente de nuevo.",
  ],
  image_too_large: [
    "A picture is too big. Try again.",
    "Una foto es muy grande. Intente de nuevo.",
  ],
  timeout: [
    "The last check didn't finish. Try again.",
    "La última revisión no terminó. Intente de nuevo.",
  ],
  admin_rejected: [
    "Our team couldn't confirm these screens. Send clearer ones.",
    "Nuestro equipo no pudo confirmar estas pantallas. Envíe unas más claras.",
  ],
  not_driver: ["Add your car first.", "Primero agregue su carro."],
};
function owDhImg(f) {
  return new Promise((ok, no) => {
    const u = URL.createObjectURL(f),
      im = new Image();
    im.onload = () => {
      try {
        const s = Math.min(
            1,
            1600 / Math.max(im.naturalWidth, im.naturalHeight),
          ),
          w = Math.max(1, Math.round(im.naturalWidth * s)),
          h = Math.max(1, Math.round(im.naturalHeight * s)),
          c = document.createElement("canvas");
        c.width = w;
        c.height = h;
        c.getContext("2d").drawImage(im, 0, 0, w, h);
        c.toBlob(
          (b) => {
            URL.revokeObjectURL(u);
            b ? ok(b) : no(new Error("img"));
          },
          "image/jpeg",
          0.85,
        );
      } catch (x) {
        URL.revokeObjectURL(u);
        no(x);
      }
    };
    im.onerror = () => {
      URL.revokeObjectURL(u);
      no(new Error("img"));
    };
    im.src = u;
  });
}
const owDhNum = (x, d) =>
  x == null ? "" : Number(x).toLocaleString(d, { maximumFractionDigits: 2 });
const owDhHash = (s) => {
  let h1 = 3735928559,
    h2 = 1103547991;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 2654435761);
    h2 = Math.imul(h2 ^ c, 1597334677);
  }
  h1 =
    Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^
    Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 =
    Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^
    Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (
    (h2 >>> 0).toString(36).padStart(7, "0") +
    (h1 >>> 0).toString(36).padStart(7, "0")
  );
};
const owDhFs = (f) =>
  f ? [f.name, f.size, f.lastModified, f.type].join("|") : "";
const owDhOpen = (s) => s === "checking" || s === "pending_review";
function OwPolice({ lang: e, uid: o }) {
  const es = e === "es" || e === "co" || /^es/i.test(String(e)),
    T = (en, sp) => (es ? sp : en),
    today = new Date(Date.now() - 5 * 3600 * 1000).toISOString().slice(0, 10),
    minD = new Date(Date.now() - 5 * 3600 * 1000 - 30 * 864e5).toISOString().slice(0, 10);
  const [st, setSt] = l.useState(null),
    [ld, setLd] = l.useState(true),
    [file, setFile] = l.useState(null),
    [cd, setCd] = l.useState(""),
    [ln, setLn] = l.useState(""),
    [lc, setLc] = l.useState(""),
    [le, setLe] = l.useState(""),
    [busy, setBusy] = l.useState(false),
    [err, setErr] = l.useState(null),
    [edit, setEdit] = l.useState(false),
    lock = l.useRef(false);
  const load = l.useCallback(async () => {
    try {
      const r = await OWSB.rpc("ride_bg_my");
      const row = r && !r.error && Array.isArray(r.data) ? r.data[0] : null;
      setSt(row || null);
    } catch {
      setSt(null);
    }
    setLd(false);
  }, []);
  l.useEffect(() => { void load(); }, [load]);
  const inp = "ow-field mt-1 block min-h-[44px] w-full rounded-xl px-3 text-sm";
  const lab = "mt-3 block text-[12px] font-bold opacity-80";
  const ERR = {
    certificate_too_old: T("That certificate is more than 30 days old. Download a new one.", "Ese certificado tiene más de 30 días. Descargue uno nuevo."),
    bad_date: T("Check the date on the certificate.", "Revise la fecha del certificado."),
    already_approved: T("Your police record is already approved.", "Sus antecedentes ya están aprobados."),
  };
  async function send() {
    if (lock.current) return;
    if (!file) return setErr(T("Choose the certificate file first.", "Elija primero el archivo del certificado."));
    if (!cd) return setErr(T("Enter the date shown on the certificate.", "Escriba la fecha que muestra el certificado."));
    if (file.size > 10485760) return setErr(T("That file is too big. Maximum 10 MB.", "El archivo es muy grande. Máximo 10 MB."));
    lock.current = true; setBusy(true); setErr(null);
    try {
      const nm = String(file.name || "file").replace(/[^A-Za-z0-9._-]/g, "_").slice(-60);
      const path = o + "/" + Date.now() + "-" + nm;
      const up = await OWSB.storage.from("ride-driver-records").upload(path, file, { contentType: file.type || "application/octet-stream", upsert: false });
      if (up.error) throw up.error;
      const r = await OWSB.rpc("ride_bg_submit", { p_path: path, p_cert_date: cd, p_licence_number: ln || null, p_licence_category: lc || null, p_licence_expiry: le || null });
      if (r && r.error) throw r.error;
      setFile(null); setEdit(false); await load();
    } catch (x) {
      const m = (x && x.message) || "";
      setErr(ERR[m] || T("That did not send. Try again.", "No se envió. Intente de nuevo."));
    }
    lock.current = false; setBusy(false);
  }
  const s = st && st.status;
  const chip = (txt, cls) => a.jsx("span", { className: "rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase " + cls, children: txt });
  const showForm = !s || s === "rejected" || edit;
  return a.jsxs("section", { "data-ow": "police-record", className: "card mt-3 p-4", children: [
    a.jsxs("div", { className: "flex flex-wrap items-center gap-2", children: [
      a.jsx("h3", { className: "text-sm font-extrabold", children: T("Police record", "Antecedentes judiciales") }),
      s === "approved" ? chip(T("Approved", "Aprobado"), "bg-teal/15 text-teal") : s === "submitted" ? chip(T("In review", "En revisión"), "bg-amber-500/15 text-amber-600") : s === "rejected" ? chip(T("Turned down", "Rechazado"), "bg-red-500/15 text-red-500") : chip(T("Not sent", "Sin enviar"), "bg-ink/10 opacity-70"),
    ] }),
    ld ? a.jsx("p", { className: "mt-2 text-xs opacity-60", children: "…" }) : null,
    !ld && st && st.required && !st.ok ? a.jsx("p", { "data-ow": "police-not-approved", role: "status", className: "mt-2 rounded-xl bg-amber-500/10 p-3 text-[12.5px] font-semibold [overflow-wrap:anywhere]", children: T("Not approved yet. You cannot go online until your police record is approved.", "Aún no está aprobado. No puede conectarse hasta que aprueben sus antecedentes.") }) : null,
    s === "rejected" && st.note ? a.jsx("p", { className: "mt-2 text-[12.5px] [overflow-wrap:anywhere]", children: T("Reason: ", "Motivo: ") + st.note }) : null,
    s === "submitted" ? a.jsx("p", { className: "mt-2 text-[12.5px] opacity-70", children: T("We have your certificate. A person is checking it.", "Recibimos su certificado. Una persona lo está revisando.") }) : null,
    s === "approved" ? a.jsx("p", { className: "mt-2 text-[12.5px] opacity-70", children: T("Your police record is approved.", "Sus antecedentes están aprobados.") }) : null,
    s === "approved" || s === "submitted" ? null : a.jsx("p", { className: "mt-2 text-[12.5px] leading-relaxed opacity-70", children: T("Download your own free certificate of judicial records from the Policía Nacional, then upload it here. It must be less than 30 days old.", "Descargue su certificado de antecedentes judiciales, gratis, en la página de la Policía Nacional y súbalo aquí. Debe tener menos de 30 días.") }),
    s === "approved" || s === "submitted" ? null : a.jsx("a", { href: "https://antecedentes.policia.gov.co:7005/WebJudicial/index.xhtml", target: "_blank", rel: "noopener noreferrer", className: "mt-2 inline-flex min-h-[44px] items-center text-[13px] font-extrabold text-teal underline", children: T("Open the Policía Nacional page", "Abrir la página de la Policía Nacional") }),
    showForm ? a.jsxs("div", { children: [
      a.jsx("label", { className: lab, children: T("Certificate (PDF or photo)", "Certificado (PDF o foto)") }),
      a.jsx("input", { type: "file", accept: "application/pdf,image/*", "data-ow": "police-file", className: inp + " py-2", onChange: (ev) => { setFile(ev.target.files && ev.target.files[0] || null); setErr(null); } }),
      a.jsx("label", { className: lab, children: T("Date on the certificate", "Fecha del certificado") }),
      a.jsx("input", { type: "date", value: cd, min: minD, max: today, "data-ow": "police-date", className: inp, onChange: (ev) => { setCd(ev.target.value); setErr(null); } }),
      a.jsx("label", { className: lab, children: T("Driver licence number", "Número de licencia de conducción") }),
      a.jsx("input", { value: ln, maxLength: 40, inputMode: "numeric", className: inp, onChange: (ev) => setLn(ev.target.value) }),
      a.jsx("label", { className: lab, children: T("Licence category", "Categoría de la licencia") }),
      a.jsxs("select", { value: lc, className: inp, onChange: (ev) => setLc(ev.target.value), children: [a.jsx("option", { value: "", children: "—" }), ["A1", "A2", "B1", "B2", "B3", "C1", "C2", "C3"].map((k) => a.jsx("option", { value: k, children: k }, k))] }),
      a.jsx("label", { className: lab, children: T("Licence expires", "La licencia vence") }),
      a.jsx("input", { type: "date", value: le, min: today, className: inp, onChange: (ev) => setLe(ev.target.value) }),
      err ? a.jsx("p", { role: "alert", "data-ow": "police-error", className: "mt-3 rounded-xl bg-red-500/10 px-3 py-2 text-[12px] font-semibold text-red-500 [overflow-wrap:anywhere]", children: err }) : null,
      a.jsx("button", { type: "button", disabled: busy, onClick: send, "data-ow": "police-send", className: "mt-3 min-h-[44px] w-full rounded-xl bg-teal px-4 text-sm font-extrabold text-white disabled:opacity-50", children: busy ? "…" : T("Send for review", "Enviar para revisión") }),
    ] }) : s === "submitted" ? a.jsx("button", { type: "button", onClick: () => setEdit(true), className: "mt-2 min-h-[44px] text-[12.5px] font-bold underline opacity-70", children: T("Send a different certificate", "Enviar otro certificado") }) : null,
  ] });
}

function OWX2({ lang: e, uid: o, vid: vidP }) {
  const es = e === "es" || e === "co" || /^es/i.test(String(e)),
    T = (en, sp) => (es ? sp : en),
    loc = es ? "es-CO" : "en-US";
  const [ds, setDs] = l.useState(""),
    [og, setOg] = l.useState(null),
    [px, setPx] = l.useState({}),
    [ls, setLs] = l.useState("loading"),
    [busy, setBusy] = l.useState(false),
    [msg, setMsg] = l.useState(null),
    [tick, setTick] = l.useState(0),
    [open, setOpen] = l.useState(null),
    [fl, setFl] = l.useState({}),
    [pf, setPf] = l.useState({}),
    [pk, setPk] = l.useState(0),
    [hyd, setHyd] = l.useState("loading"),
    [hk, setHk] = l.useState(0),
    [sub, setSub] = l.useState({}),
    [, hcB] = l.useState(0);
  l.useEffect(() => {
    const f = () => hcB((x) => x + 1);
    OWHC.subs.add(f);
    OWA.subs.add(f);
    return () => {
      OWHC.subs.delete(f);
      OWA.subs.delete(f);
    };
  }, []);
  const [opK, setOpK] = l.useState(null),
    opR = l.useRef(null),
    opSeq = l.useRef(0),
    openR = l.useRef(null),
    dsR = l.useRef("");
  openR.current = open;
  dsR.current = ds;
  const inf = l.useRef(false),
    sinf = l.useRef({}),
    dsT = l.useRef(false),
    seq = l.useRef(0),
    alive = l.useRef(false),
    uidR = l.useRef(o),
    pref = l.useRef({});
  const flR = l.useRef({}),
    selfR = l.useRef(null),
    okR = l.useRef({}),
    hydR = l.useRef(false),
    savedR = l.useRef({}),
    revR = l.useRef({}),
    keyR = l.useRef({}),
    attR = l.useRef({}),
    dlR = l.useRef({}),
    outR = l.useRef({}),
    snapR = l.useRef({});
  flR.current = fl;
  async function load() {
    const my = ++seq.current;
    try {
      const r = await OWSB.from("ride_vehicles")
        .select("driving_since")
        .eq("owner_id", o)
        .maybeSingle();
      const v = await OWSB.from("ride_driver_platforms")
        .select("platform,rating,trips,member_since,status,verified_at")
        .eq("driver_id", o)
        .eq("status", "verified");
      const q = await OWSB.from("ride_platform_proofs")
        .select(
          "platform,status,reason_code,created_at,updated_at,submission_key",
        )
        .eq("driver_id", o)
        .order("created_at", { ascending: false })
        .limit(40);
      if (
        r.error ||
        v.error ||
        q.error ||
        !r.data ||
        !Array.isArray(v.data) ||
        !Array.isArray(q.data)
      )
        throw new Error("read");
      if (my !== seq.current || !alive.current || uidR.current !== o)
        return "stale";
      const dq = owDraftMode() && OWA.s.draft && "driving_since" in OWA.s.draft ? OWA.s.draft.driving_since : r.data.driving_since,
        d0 = dq ? String(dq).slice(0, 10) : "",
        m = {};
      v.data.forEach((x) => {
        m[x.platform] = { v: x, all: [] };
      });
      q.data.forEach((x) => {
        const c = m[x.platform] || (m[x.platform] = { all: [] });
        c.all.push(x);
        if (!c.p) c.p = x;
      });
      if (!dsT.current) setDs(d0);
      setOg((g) => (g && dsT.current ? g : { since: d0 }));
      pref.current = m;
      setPx(m);
      setLs("ready");
      return "ok";
    } catch {
      if (my === seq.current && alive.current)
        setLs((s) => (s === "ready" ? s : "error"));
      return my === seq.current ? "fail" : "stale";
    }
  }
  l.useEffect(() => {
    uidR.current = o;
    opR.current = null;
    setOpK(null);
    dsT.current = false;
    setPx({});
    setFl({});
    savedR.current = {};
    revR.current = {};
    keyR.current = {};
    attR.current = {};
    dlR.current = {};
    setPf({});
    outR.current = {};
    setHyd("loading");
    setSub({});
    setOpen(null);
    setOg(null);
    setMsg(null);
    setLs("loading");
  }, [o]);
  l.useEffect(() => {
    let live = true,
      tm = 0;
    hydR.current = false;
    setHyd("loading");
    tm = setTimeout(() => {
      if (live && !hydR.current) setHyd("unavailable");
    }, 8000);
    OWDLX(o).then((r) => {
      if (!live || uidR.current !== o) return;
      clearTimeout(tm);
      const m = r.map || {};
      for (const k of Object.keys(m)) {
        if (!(k in flR.current) && !(k in savedR.current)) {
          savedR.current[k] = m[k];
          revR.current[k] = (r.rev || {})[k] || "";
        }
      }
      setFl((s) => {
        const n = { ...s };
        for (const k of Object.keys(m)) if (!(k in s)) n[k] = m[k];
        return n;
      });
      hydR.current = true;
      setHyd(r.ok ? "ready" : "unavailable");
    });
    return () => {
      live = false;
      clearTimeout(tm);
    };
  }, [o, hk]);
  /* Per-platform changed-record writes. Never rewrites the whole owner. Only a committed write counts as saved. */
  const owSg = (f) => owDhFs(f.a) + "#" + owDhFs(f.r);
  const pfClr = (k) =>
    setPf((s) => {
      if (!s[k]) return s;
      const n = { ...s };
      delete n[k];
      return n;
    });
  async function pull(uid, k) {
    const r = await OWDG(uid, k);
    if (uidR.current !== uid) return;
    if (r.rev && revR.current[k] === r.rev) return;
    if (!r.ok && !r.d) return;
    if (r.d) {
      savedR.current[k] = r.d;
      revR.current[k] = r.rev;
      setFl((s) => ({ ...s, [k]: r.d }));
    } else {
      delete savedR.current[k];
      delete revR.current[k];
      setFl((s) => {
        if (!s[k]) return s;
        const n = { ...s };
        delete n[k];
        return n;
      });
    }
  }
  l.useEffect(() => {
    if (!hydR.current) return;
    const uid = o,
      sv = savedR.current,
      at = attR.current,
      dl = dlR.current;
    for (const k of Object.keys(fl)) {
      const cur = fl[k];
      if (!cur || !(cur.a || cur.r)) continue;
      const was = sv[k];
      if (was && was.a === cur.a && was.r === cur.r) continue;
      if (at[k] && at[k].v === cur) continue;
      at[k] = { v: cur };
      delete dl[k];
      OWDP(uid, k, cur, cur.a && cur.r ? owSg(cur) : "").then((r) => {
        if (uidR.current !== uid) return;
        if (!at[k] || at[k].v !== cur) {
          const nw = flR.current[k];
          if (r.s === "committed" && !(nw && (nw.a || nw.r))) OWDD(uid, k, r.rev);
          return;
        }
        if (r.s === "committed") {
          sv[k] = cur;
          revR.current[k] = r.rev;
          delete at[k];
          pfClr(k);
        } else {
          setPf((s) => ({ ...s, [k]: { t: "put" } }));
        }
      });
    }
    for (const k of Object.keys(at)) {
      if (!fl[k] || !(fl[k].a || fl[k].r)) {
        delete at[k];
        pfClr(k);
      }
    }
    for (const k of Object.keys(sv)) {
      if (fl[k] && (fl[k].a || fl[k].r)) continue;
      if (dl[k]) continue;
      const rv = revR.current[k];
      dl[k] = { rv };
      OWDD(uid, k, rv).then((r) => {
        if (uidR.current !== uid || !dl[k] || dl[k].rv !== rv) return;
        if (r === "committed") {
          delete sv[k];
          delete revR.current[k];
          delete dl[k];
          pfClr(k);
        } else if (r === "stale") {
          delete dl[k];
          pull(uid, k);
        } else {
          setPf((s) => ({ ...s, [k]: { t: "del" } }));
        }
      });
    }
  }, [fl, pk]);
  function retryPf(k) {
    delete attR.current[k];
    delete dlR.current[k];
    pfClr(k);
    setPk((x) => x + 1);
  }
  /* Another tab changed one platform: read only that record. */
  l.useEffect(() => {
    if (!o) return;
    const uid = o;
    return OWDSUB(uid, async (m) => {
      if (uidR.current !== uid || !hydR.current) return;
      const k = m.k;
      if (m.rev && revR.current[k] === m.rev) return;
      await pull(uid, k);
    });
  }, [o]);
  l.useEffect(() => {
    alive.current = true;
    load();
    return () => {
      alive.current = false;
      seq.current++;
    };
  }, [o, tick]);
  const waiting = OWPL.some(([k]) => {
    const p = (px[k] || {}).p;
    return p && owDhOpen(p.status);
  });
  l.useEffect(() => {
    const go = () => {
      if (document.visibilityState === "visible" && alive.current) load();
    };
    const id = waiting ? setInterval(go, 8e3) : 0;
    document.addEventListener("visibilitychange", go);
    window.addEventListener("focus", go);
    return () => {
      id && clearInterval(id);
      document.removeEventListener("visibilitychange", go);
      window.removeEventListener("focus", go);
    };
  }, [o, waiting]);
  async function saveSince(pin) {
    const dv = pin === void 0 ? ds : pin;
    if (ls !== "ready" || !og || inf.current) return false;
    if (dv === og.since) return true;
    inf.current = true;
    let okS = false;
    setBusy(true);
    setMsg(null);
    try {
      const today = OWTD();
      if (dv && (dv > today || dv < "1950-01-01"))
        throw OWE(
          T(
            "Check the date you started driving.",
            "Revise la fecha en que empezó a manejar.",
          ),
        );
      const sent = dv;
      let good = false;
      try {
        const rs = owDraftMode() ? await owDraftSave({ driving_since: sent || null }).then(() => ({}), (error) => ({ error })) : await OWSB.rpc("ride_driver_extras_save", {
          p_set_since: true,
          p_since: sent || null,
          p_upsert: [],
          p_remove: [],
        });
        good = !rs.error;
      } catch {
        good = false;
      }
      if (!good) {
        let rb = null;
        try {
          const rd = await OWSB.from("ride_vehicles")
            .select("driving_since")
            .eq("owner_id", o)
            .maybeSingle();
          if (!rd.error && rd.data)
            rb = rd.data.driving_since
              ? String(rd.data.driving_since).slice(0, 10)
              : "";
        } catch {}
        if (rb === null)
          throw OWE(
            T(
              "We couldn't confirm the date was saved. Check it and try again.",
              "No pudimos confirmar que la fecha se guardó. Revísela e intente de nuevo.",
            ),
          );
        if (rb !== sent) throw new Error("save");
      }
      setOg({ since: sent });
      okS = true;
      setMsg({
        ok: true,
        t:
          dsR.current !== sent
            ? T(
                "Saved. You changed it while saving. Save again to keep it.",
                "Guardado. Lo cambió mientras guardaba. Guarde de nuevo para conservarlo.",
              )
            : T("Saved", "Guardado"),
      });
    } catch (x) {
      setMsg({
        ok: false,
        t:
          x && x.ow
            ? x.message
            : T(
                "We couldn't save this. Nothing was changed. Try again in a moment.",
                "No pudimos guardar. No se cambió nada. Intente de nuevo en un momento.",
              ),
      });
    }
    inf.current = false;
    setBusy(false);
    return okS;
  }
  const setErr = (k, t) => setSub((s) => ({ ...s, [k]: { err: t } }));
  const done = (k, op) => {
    if (op && (opR.current !== op || !alive.current || uidR.current !== op.uid))
      return;
    okR.current[k] = true;
    delete keyR.current[k];
    OWAC(o, k);
    setSub((s) => {
      const n = { ...s };
      delete n[k];
      return n;
    });
    setFl((s) => {
      const cu = s[k];
      if (op && op.a && cu && (cu.a !== op.a || cu.r !== op.r)) return s;
      const n = { ...s };
      delete n[k];
      return n;
    });
    setOpen((p) => (p === k ? null : p));
    setTick((x) => x + 1);
  };
  function keyFor(k, fa, fr) {
    const pre = "d" + owDhHash(owDhFs(fa) + "#" + owDhFs(fr) + "#" + k),
      all = ((px[k] || {}).all || []).filter(
        (x) => String(x.submission_key || "").indexOf(pre + "-") === 0,
      ),
      openOne = all.find((x) => x.status === "checking");
    return openOne ? openOne.submission_key : pre + "-" + all.length;
  }
  const owOutOf = (st) =>
    st === "verified" || st === "approved"
      ? "verified"
      : st === "rejected" || st === "unsupported"
        ? "rejected"
        : st === "pending_review" || st === "checking" || st === "needs_review"
          ? "pending"
          : "";
  async function readBack() {
    let r = await load();
    if (r === "stale") r = await load();
    return r;
  }
  async function finishCall(k, key, op) {
    let res;
    try {
      res = await OWSB.functions.invoke("ride-platform-verify", {
        body: {
          platform: k,
          submission_key: key,
          account_path: o + "/" + k + "/" + key + "-a.jpg",
          rating_path: o + "/" + k + "/" + key + "-r.jpg",
        },
      });
    } catch (x) {
      res = { error: x };
    }
    if (!res.error && res.data && res.data.status) {
      let ty = owOutOf(res.data.status);
      const rb = await readBack();
      if (rb === "ok") {
        const row = ((pref.current[k] || {}).all || []).find(
          (x) => x.submission_key === key,
        );
        if (row && owOutOf(row.status)) ty = owOutOf(row.status);
      }
      if (!ty) ty = "unknown";
      if (ty === "unknown") {
        setErr(
          k,
          T(
            "We couldn't confirm what happened. Your pictures are saved. Tap Submit again. Nothing is sent twice.",
            "No pudimos confirmar qué pasó. Sus fotos están guardadas. Toque Enviar de nuevo. Nada se envía dos veces.",
          ),
        );
        return { t: "unknown" };
      }
      OWAC(o, k, key);
      done(k, op);
      return { t: ty };
    }
    let st = 0,
      bd = null;
    try {
      st = res.error && res.error.context && res.error.context.status;
      bd = res.error && res.error.context && (await res.error.context.json());
    } catch {}
    const er = bd && bd.error;
    if (st === 429 || er === "too_many_attempts") {
      setErr(
        k,
        T(
          "You've tried five times today. Try again tomorrow.",
          "Ya lo intentó cinco veces hoy. Intente de nuevo mañana.",
        ),
      );
      return { t: "blocked" };
    } else if (st === 409 || er === "already_open") {
      setErr(
        k,
        T(
          "We're already checking your screens.",
          "Ya estamos revisando sus pantallas.",
        ),
      );
      setTick((x) => x + 1);
      return { t: "blocked" };
    } else if (st === 403 || er === "not_driver") {
      setErr(k, T("Add your car first.", "Primero agregue su carro."));
      return { t: "blocked" };
    }
    const rb = await readBack();
    if (rb === "ok") {
      const row = ((pref.current[k] || {}).all || []).find(
        (x) => x.submission_key === key,
      );
      if (row) {
        const ty2 = owOutOf(row.status);
        if (!ty2) {
          setErr(
            k,
            T(
              "We couldn't confirm what happened. Your pictures are saved. Tap Submit again. Nothing is sent twice.",
              "No pudimos confirmar qué pasó. Sus fotos están guardadas. Toque Enviar de nuevo. Nada se envía dos veces.",
            ),
          );
          return { t: "unknown" };
        }
        OWAC(o, k, key);
        done(k, op);
        return { t: ty2 };
      }
      setErr(
        k,
        T(
          "It did not go through. Your pictures are saved. Tap Submit again.",
          "No se envió. Sus fotos están guardadas. Toque Enviar de nuevo.",
        ),
      );
      return { t: "notsent" };
    }
    setErr(
      k,
      T(
        "We couldn't confirm it went through. It may have. Your pictures are saved. Tap Submit again. Nothing is sent twice.",
        "No pudimos confirmar que se envió. Puede que sí. Sus fotos están guardadas. Toque Enviar de nuevo. Nada se envía dos veces.",
      ),
    );
    return { t: "unknown" };
  }
  async function send(k, op, pf) {
    const f = pf || fl[k] || {};
    if (!f.a || !f.r || sinf.current[k]) return { t: "skip" };
    sinf.current[k] = true;
    setSub((s) => ({ ...s, [k]: { busy: true } }));
    const sg = op && op.sg ? op.sg : owDhFs(f.a) + "#" + owDhFs(f.r),
      kk = keyR.current[k];
    let key = kk && kk.sig === sg ? kk.key : "";
    if (!key) {
      /* the unresolved attempt lives in this platform's draft record: it survives reload and is the same in every tab */
      const sa = await OWAG(o, k);
      key = sa.ok && sa.att && sa.att.sig === sg ? sa.att.key : keyFor(k, f.a, f.r);
    }
    /* the revision is the one captured with the displayed files when the press began (not the stale memo) */
    const pk2 = await OWAS(o, k, { sig: sg, key: key, rev: op && typeof op.rv === "string" ? op.rv : OWRV(o, k) });
    if (pk2.s !== "committed" && pk2.s !== "existing") {
      /* nothing is uploaded or submitted unless this attempt is safely stored first, so a reload can never start a second one */
      setErr(
        k,
        pk2.s === "nodraft" || pk2.s === "stale"
          ? T(
              "Your saved pictures changed. Nothing was sent. Check them and tap Submit again.",
              "Sus fotos guardadas cambiaron. No se envió nada. Revíselas y toque Enviar de nuevo.",
            )
          : T(
              "We couldn't save this send safely on your phone. Nothing was sent. Tap Submit again.",
              "No pudimos guardar este envío de forma segura en su teléfono. No se envió nada. Toque Enviar de nuevo.",
            ),
      );
      sinf.current[k] = false;
      outR.current[k] = { t: "notsent" };
      /* refresh the visible snapshot from the stored draft so the retry uses what is really saved */
      if (pk2.s === "stale") {
        try {
          await pull(o, k);
        } catch {}
      }
      return outR.current[k];
    }
    key = pk2.key;
    keyR.current[k] = { sig: sg, key: key };
    const pa = o + "/" + k + "/" + key + "-a.jpg",
      pr = o + "/" + k + "/" + key + "-r.jpg";
    let stage = 0;
    try {
      const A = await owDhImg(f.a),
        R = await owDhImg(f.r);
      for (const [p, b] of [
        [pa, A],
        [pr, R],
      ]) {
        const up = await OWSB.storage
          .from("ride-platform-proofs")
          .upload(p, b, { contentType: "image/jpeg", upsert: false });
        if (
          up.error &&
          !/duplicate|already exists|exists/i.test(
            String(up.error.message || "") +
              String(up.error.statusCode || "") +
              String(up.error.error || ""),
          )
        )
          throw new Error("up");
        stage++;
      }
    } catch {
      setErr(
        k,
        stage >= 1
          ? T(
              "The first picture is saved, but the second didn't upload. Nothing was sent yet. Tap Submit to send it.",
              "La primera foto está guardada, pero la segunda no subió. Aún no se envió nada. Toque Enviar para mandarla.",
            )
          : T(
              "We couldn't upload the pictures. Nothing was submitted. Try again.",
              "No pudimos subir las fotos. No se envió nada. Intente de nuevo.",
            ),
      );
      sinf.current[k] = false;
      outR.current[k] = { t: "notsent" };
      return outR.current[k];
    }
    const oc = await finishCall(k, key, op);
    sinf.current[k] = false;
    outR.current[k] = oc;
    setSub((s) =>
      s[k] && s[k].busy
        ? (() => {
            const n = { ...s };
            delete n[k];
            return n;
          })()
        : s,
    );
    return oc;
  }
  async function resume(k, key) {
    if (sinf.current[k] || opR.current || inf.current) return;
    const op = { id: ++opSeq.current, k: k, uid: o };
    opR.current = op;
    setOpK(k);
    sinf.current[k] = true;
    setSub((s) => ({ ...s, [k]: { busy: true } }));
    try {
      await finishCall(k, key, op);
    } finally {
      sinf.current[k] = false;
      if (opR.current === op) {
        opR.current = null;
        setOpK(null);
      }
    }
    setSub((s) =>
      s[k] && s[k].busy
        ? (() => {
            const n = { ...s };
            delete n[k];
            return n;
          })()
        : s,
    );
  }
  async function sendPackage(k) {
    if (opR.current || inf.current || sinf.current[k]) return;
    const f0 = fl[k] || {};
    if (!f0.a || !f0.r) return;
    const op = { id: ++opSeq.current, k: k, uid: o, ds: ds, a: f0.a, r: f0.r, rv: revR.current[k] || "", sg: owDhFs(f0.a) + "#" + owDhFs(f0.r) };
    opR.current = op;
    setOpK(k);
    try {
      if (op.ds !== (og && og.since)) {
        const okS = await saveSince(op.ds);
        if (!okS) return;
        if (
          opR.current !== op ||
          !alive.current ||
          uidR.current !== op.uid ||
          openR.current !== k
        )
          return;
      }
      await send(k, op, { a: op.a, r: op.r });
    } finally {
      if (opR.current === op) {
        opR.current = null;
        setOpK(null);
      }
    }
  }
  async function sendDraft(k) {
    okR.current[k] = false;
    outR.current[k] = null;
    const f0 = flR.current[k] || {};
    if (!f0.a || !f0.r) return { t: "skip" };
    if (opR.current || inf.current || sinf.current[k]) return { t: "skip" };
    const op = {
      id: ++opSeq.current,
      k: k,
      uid: o,
      ds: dsR.current,
      a: f0.a,
      r: f0.r,
      rv: revR.current[k] || "",
      sg: owDhFs(f0.a) + "#" + owDhFs(f0.r),
    };
    opR.current = op;
    setOpK(k);
    try {
      if (op.ds !== (og && og.since)) {
        const okS = await saveSince(op.ds);
        if (!okS) return { t: "skip" };
        if (opR.current !== op || !alive.current || uidR.current !== op.uid)
          return { t: "skip" };
      }
      outR.current[k] = await send(k, op, { a: op.a, r: op.r });
    } finally {
      if (opR.current === op) {
        opR.current = null;
        setOpK(null);
      }
    }
    return outR.current[k] || { t: "unknown" };
  }
  selfR.current = { sendDraft: sendDraft };
  l.useEffect(() => {
    const rdy = OWPL.filter(([k]) => {
        const f = fl[k] || {},
          p = (px[k] || {}).p;
        return f.a && f.r && !(p && owDhOpen(p.status));
      }),
      bk = rdy.map((x) => x[0]).join(",") + "/" + OWPL.filter(([k]) => { const c = px[k] || {}; return !!c.v || !!(c.p && owDhOpen(c.p.status)); }).length;
    const sigs = {};
    rdy.forEach(([k]) => {
      const f = fl[k] || {};
      sigs[k] = owDhFs(f.a) + "#" + owDhFs(f.r);
    });
    OWRS("apps", {
      /* drv2: after a No the pictures stay on the phone but are never sent */
      added: rdy.length,
      sig:
        (OWHC.v === "no" ? "no|" : "") +
        bk +
        "|" +
        (opK || "") +
        "|" +
        (busy ? 1 : 0) +
        "|" +
        ls +
        "|" +
        hyd +
        "|" +
        (o || "") +
        "|" +
        (vidP || "") +
        "|" +
        Object.keys(sigs)
          .map((k) => k + sigs[k])
          .join("~"),
      uid: o,
      vid: vidP,
      hyd: hyd,
      ls: ls,
      settled: hyd === "ready" && ls === "ready",
      ready: OWHC.v === "no" ? [] : rdy,
      sigs: sigs,
      rev: (k) => revR.current[k] || "",
      busy: !!opK || busy,
      sent: OWPL.filter(([k]) => {
        const c = px[k] || {};
        return !!c.v || !!(c.p && owDhOpen(c.p.status));
      }).length,
      send: (k) => selfR.current.sendDraft(k),
      retryHyd: () => setHk((x) => x + 1),
    });
  });
  l.useEffect(
    () => () => {
      OWRS("apps", null);
    },
    [],
  );
  const hd = a.jsx("h2", {
    className: "sr-only",
    children: T("Driving history", "Historial de manejo"),
  });
  if (ls === "loading") return null;
  if (ls === "error")
    return a.jsxs("section", {
      className: "card mt-3 !p-4",
      "data-ow": "ride-driver-extras",
      role: "alert",
      children: [
        hd,
        a.jsx("p", {
          className: "mt-1 text-[13px] leading-snug",
          children: T(
            "We couldn't load these details, so nothing can be saved yet.",
            "No pudimos cargar estos datos, así que aún no se puede guardar.",
          ),
        }),
        a.jsx("button", {
          type: "button",
          "data-ow": "driver-extras-retry",
          onClick: () => setTick((x) => x + 1),
          className: "btn-secondary mt-3 min-h-[44px] w-full",
          children: T("Try again", "Intentar de nuevo"),
        }),
      ],
    });
  return a.jsxs("section", {
    className: "card mt-3 !p-4",
    "data-ow": "ride-driver-extras",
    children: [
      hd,
      a.jsx("p", {
        className: "mt-1 text-[13px] leading-snug opacity-70",
        children: T(
          "Passengers see ratings we verified from your screenshots. You can't type a rating.",
          "Los pasajeros ven calificaciones que verificamos con sus capturas. No se puede escribir una calificación.",
        ),
      }),
      a.jsxs("label", {
        className: "mt-3 block text-[13px] font-bold",
        children: [
          T("Driving since", "Maneja desde"),
          a.jsx(OWD, {
            lang: e,
            dataOw: "driving-since",
            disabled: busy || !!opK,
            value: ds,
            min: "1950-01-01",
            max: "today",
            clearable: !0,
            title: T("Driving since", "Maneja desde"),
            onChange: (v) => {
              dsT.current = true;
              setDs(v);
            },
          }),
        ],
      }),
      ds !== (og && og.since) &&
        a.jsx("button", {
          type: "button",
          disabled: busy || ls !== "ready" || !!opK,
          onClick: () => void saveSince(),
          "aria-busy": busy,
          "data-ow": "driver-extras-save",
          className: "btn-primary mt-3 min-h-[44px] w-full disabled:opacity-50",
          children: busy
            ? T("Saving…", "Guardando…")
            : T("Save date", "Guardar fecha"),
        }),
      msg &&
        a.jsx("p", {
          role: msg.ok ? "status" : "alert",
          className:
            "mt-3 text-sm font-bold " +
            (msg.ok ? "" : "text-rose-600 dark:text-rose-300"),
          children: msg.t,
        }),
      a.jsx("h3", {
        className: "mt-4 text-[14px] font-extrabold",
        children: T("Ride apps", "Apps de viajes"),
      }),
      OWPL.map(([k, n]) => {
        const c = px[k] || {},
          v = c.v,
          p = c.p,
          wait = p && owDhOpen(p.status),
          stale =
            p &&
            p.status === "checking" &&
            Date.now() - Date.parse(p.updated_at || p.created_at) > 15e4,
          rej =
            p &&
            p.status === "rejected" &&
            (!v || Date.parse(p.created_at) > Date.parse(v.verified_at || 0)),
          sb = sub[k] || {},
          f = fl[k] || {},
          isOpen = open === k && !wait,
          gb = busy || !!opK,
          zb = !!sb.busy || gb;
        const why =
          rej && p.reason_code && OWDH_WHY[p.reason_code]
            ? T(OWDH_WHY[p.reason_code][0], OWDH_WHY[p.reason_code][1])
            : rej
              ? T(
                  "We couldn't confirm these screens. Try again with clearer ones.",
                  "No pudimos confirmar estas pantallas. Intente de nuevo con unas más claras.",
                )
              : null;
        return a.jsxs(
          "div",
          {
            className: "mt-1.5 rounded-xl border px-3 py-1.5 ow-edge",
            "data-ow": "platform-" + k,
            "data-state": v
              ? "verified"
              : wait
                ? "pending"
                : rej
                  ? "rejected"
                  : "none",
            "data-recheck": v && wait ? "1" : "0",
            children: [
              a.jsxs("div", {
                className:
                  "flex min-h-[44px] items-center gap-3 text-[14px] font-bold",
                children: [
                  a.jsx("span", { children: n }),
                  !wait && !isOpen && !(f.a && f.r)
                    ? a.jsx("button", {
                        type: "button",
                        "data-ow": "proof-open-" + k,
                        disabled: gb,
                        onClick: () => {
                          snapR.current[k] = fl[k] || null;
                          setOpen(k);
                        },
                        className:
                          "ow-tap ml-auto min-h-[44px] shrink-0 whitespace-nowrap rounded-xl px-3 text-[13px] font-bold disabled:opacity-50",
                        style: {
                          background: "color-mix(in srgb, currentColor 7%, transparent)",
                          border: "1px solid color-mix(in srgb, currentColor 35%, transparent)",
                        },
                        children: v
                          ? T("Update my rating", "Actualizar mi calificación")
                          : T("Add my screenshots", "Agregar mis capturas"),
                      })
                    : a.jsx("span", {
                        className:
                          "ml-auto rounded-full px-2.5 py-0.5 text-right text-[11.5px] font-bold " +
                          (v || wait || (f.a && f.r) ? "bg-teal/15 text-teal-deep dark:text-teal" : ""),
                        children: v
                          ? T("Verified", "Verificado")
                          : wait
                            ? (owLocked() ? T("In review", "En revisión") : T("Added", "Agregado"))
                            : f.a && f.r
                              ? T("Added", "Agregado")
                              : "",
                      }),
                ],
              }),
              pf[k] &&
                a.jsxs("div", {
                  role: "alert",
                  "data-ow": "proof-persist-err-" + k,
                  className: "mt-1 rounded-xl bg-amber-500/10 p-3 text-[13px] font-semibold leading-snug",
                  children: [
                    pf[k].t === "del"
                      ? T(
                          "We couldn't remove the saved copy of these screenshots. It may come back after you reload.",
                          "No pudimos quitar la copia guardada de estas capturas. Puede volver a aparecer al recargar.",
                        )
                      : T(
                          "We couldn't save these screenshots on this phone. If you close or reload this page you will need to add them again.",
                          "No pudimos guardar estas capturas en este teléfono. Si cierra o recarga esta página tendrá que agregarlas de nuevo.",
                        ),
                    a.jsx("button", {
                      type: "button",
                      "data-ow": "proof-persist-retry-" + k,
                      disabled: zb,
                      onClick: () => retryPf(k),
                      className:
                        "ow-tap ow-edge mt-2 min-h-[44px] w-full rounded-xl border text-[14px] font-bold disabled:opacity-50",
                      children: T("Try saving again", "Intentar guardar de nuevo"),
                    }),
                  ],
                }),
              v &&
                a.jsx("p", {
                  className: "text-[13px] leading-snug",
                  "data-ow": "platform-" + k + "-facts",
                  children: [
                    owDhNum(v.rating, loc) + " ★",
                    v.trips != null
                      ? owDhNum(v.trips, loc) + " " + T("trips", "viajes")
                      : null,
                    v.member_since
                      ? T("since ", "desde ") +
                        String(v.member_since).slice(0, 4)
                      : null,
                  ]
                    .filter(Boolean)
                    .join(" · "),
                }),
              wait &&
                p.status !== "pending_review" &&
                a.jsx("p", {
                  className: "text-[13px] leading-snug opacity-80",
                  "data-ow": "platform-" + k + "-wait",
                  children:
                    p.status === "pending_review"
                      ? T(
                          "A person on our team is reviewing your screens. This updates here by itself.",
                          "Una persona de nuestro equipo está revisando sus pantallas. Esto se actualiza solo.",
                        )
                      : stale
                        ? T(
                            "This check didn't finish.",
                            "Esta revisión no terminó.",
                          )
                        : T(
                            "We're receiving your screens. This updates here by itself.",
                            "Estamos recibiendo sus pantallas. Esto se actualiza solo.",
                          ),
                }),
              stale &&
                a.jsx("button", {
                  type: "button",
                  "data-ow": "proof-resume-" + k,
                  disabled: zb,
                  onClick: () => void resume(k, p.submission_key),
                  className: "btn-secondary mt-2 min-h-[44px] w-full",
                  children: sb.busy
                    ? T("Checking…", "Revisando…")
                    : T("Try again", "Intentar de nuevo"),
                }),
              stale &&
                sb.err &&
                a.jsx("p", {
                  role: "alert",
                  className:
                    "mt-2 text-[13px] font-bold text-rose-600 dark:text-rose-300",
                  children: sb.err,
                }),
              why &&
                a.jsx("p", {
                  role: "alert",
                  "data-ow": "platform-" + k + "-why",
                  className:
                    "mt-1 text-[13px] leading-snug text-rose-600 dark:text-rose-300",
                  children: why,
                }),
              !wait &&
                !isOpen &&
                f.a &&
                f.r &&
                a.jsxs("div", {
                  "data-ow": "proof-added-" + k,
                  className: "mt-2 rounded-xl bg-teal/10 p-3",
                  style: { border: "1px solid rgba(20,184,166,.22)" },
                  children: [
                    a.jsx("p", {
                      role: "status",
                      className: "text-[13px] font-bold",
                      children: T(
                        "Added · 2 screenshots",
                        "Agregadas · 2 capturas",
                      ),
                    }),
                    a.jsx("p", {
                      className: "mt-0.5 text-[12px] leading-snug opacity-70",
                      children: T(
                        "They go with your application when you submit it below.",
                        "Van con su solicitud cuando la envíe abajo.",
                      ),
                    }),
                    sb.err &&
                      a.jsx("p", {
                        role: "alert",
                        "data-ow": "proof-err-" + k,
                        className:
                          "mt-2 text-[13px] font-bold text-rose-600 dark:text-rose-300",
                        children: sb.err,
                      }),
                    a.jsxs("div", {
                      className: "mt-2 grid grid-cols-2 gap-2",
                      children: [
                        a.jsx("button", {
                          type: "button",
                          "data-ow": "proof-change-" + k,
                          disabled: gb,
                          onClick: () => {
                            snapR.current[k] = fl[k] || null;
                            setOpen(k);
                          },
                          className: "ow-tap ow-edge min-h-[44px] rounded-xl border text-[14px] font-bold",
                          children: T("Change", "Cambiar"),
                        }),
                        a.jsx("button", {
                          type: "button",
                          "data-ow": "proof-remove-" + k,
                          disabled: gb,
                          onClick: () => {
                            setFl((s) => {
                              const n = { ...s };
                              delete n[k];
                              return n;
                            });
                            setSub((s) => {
                              const n = { ...s };
                              delete n[k];
                              return n;
                            });
                          },
                          className: "ow-tap ow-edge min-h-[44px] rounded-xl border text-[14px] font-bold",
                          children: T("Remove", "Quitar"),
                        }),
                      ],
                    }),
                  ],
                }),
              isOpen &&
                a.jsxs("div", {
                  className: "mt-2",
                  "data-ow": "proof-form-" + k,
                  children: [
                    a.jsx("style", {
                      children:
                        ".ow-file-pill:focus-within{outline:2px solid #14B8A6;outline-offset:2px}.ow-ra-add{background:#0F766E;color:#fff;border:0;box-shadow:0 1px 2px rgba(15,118,110,.35)}.dark .ow-ra-add{background:#14B8A6;color:#0B0F1A}.ow-ra-add:disabled{opacity:.5}",
                    }),
                    a.jsx("p", {
                      className: "text-[12.5px] leading-snug opacity-75",
                      children: T(
                        "Add 2 screenshots from the " + n + " driver app.",
                        "Agregue 2 capturas de la app de conductor de " + n + ".",
                      ),
                    }),
                    [
                      [
                        "a",
                        T(
                          "1. Account screen (shows your name)",
                          "1. Pantalla de cuenta (muestra su nombre)",
                        ),
                      ],
                      [
                        "r",
                        T(
                          "2. Rating screen (rating, trips, since when)",
                          "2. Pantalla de calificación (nota, viajes, desde cuándo)",
                        ),
                      ],
                    ].map(([w, lb]) =>
                      a.jsxs(
                        "label",
                        {
                          className: "mt-5 block text-[13px] font-bold",
                          children: [
                            a.jsx("span", {
                              className: "block leading-snug",
                              children: lb,
                            }),
                            a.jsxs("span", {
                              className: "ow-file-pill ow-edge ow-tap",
                              style: {
                                position: "relative",
                                display: "inline-flex",
                                alignItems: "center",
                                justifyContent: "center",
                                marginTop: 10,
                                minHeight: 40,
                                padding: "0 18px",
                                border: "1.5px solid rgba(20,184,166,.7)",
                                background: "rgba(20,184,166,.10)",
                                borderRadius: 9999,
                                fontSize: 13,
                                fontWeight: 700,
                                cursor: zb ? "default" : "pointer",
                                opacity: zb ? 0.6 : 1,
                              },
                              children: [
                                a.jsx("input", {
                                  type: "file",
                                  accept: "image/jpeg,image/png,image/webp",
                                  "data-ow": "proof-file-" + w + "-" + k,
                                  disabled: zb,
                                  onChange: (r) => {
                                    const g =
                                      r.target.files && r.target.files[0];
                                    setFl((s) => ({
                                      ...s,
                                      [k]: { ...(s[k] || {}), [w]: g || null },
                                    }));
                                    setSub((s) => {
                                      const x = { ...s };
                                      delete x[k];
                                      return x;
                                    });
                                  },
                                  style: {
                                    position: "absolute",
                                    width: 1,
                                    height: 1,
                                    opacity: 0,
                                    overflow: "hidden",
                                    clipPath: "inset(50%)",
                                  },
                                }),
                                f[w]
                                  ? T("Change file", "Cambiar archivo")
                                  : T("Choose file", "Elegir archivo"),
                              ],
                            }),
                            f[w] &&
                              a.jsx("span", {
                                className:
                                  "mt-2 block truncate text-[12px] font-semibold opacity-70",
                                children: f[w].name,
                              }),
                          ],
                        },
                        w,
                      ),
                    ),
                    !stale &&
                      sb.err &&
                      a.jsx("p", {
                        role: "alert",
                        "data-ow": "proof-err-" + k,
                        className:
                          "mt-2 text-[13px] font-bold text-rose-600 dark:text-rose-300",
                        children: sb.err,
                      }),
                    a.jsxs("div", {
                      style: { display: "flex", flexDirection: "column-reverse", gap: 8, marginTop: 18 },
                      children: [
                        a.jsx("button", {
                          type: "button",
                          disabled: zb,
                          onClick: () => {
                            if (opR.current) return;
                            setFl((s) => {
                              const n = { ...s };
                              snapR.current[k]
                                ? (n[k] = snapR.current[k])
                                : delete n[k];
                              return n;
                            });
                            setOpen(null);
                            setSub((s) => {
                              const x = { ...s };
                              delete x[k];
                              return x;
                            });
                          },
                          className: "btn-secondary min-h-[44px]",
                          children: T("Cancel", "Cancelar"),
                        }),
                        a.jsx("button", {
                          type: "button",
                          "data-ow": "proof-add-" + k,
                          disabled: !f.a || !f.r || zb,
                          onClick: () => {
                            if (opR.current) return;
                            setOpen(null);
                          },
                          className:
                            "ow-ra-add ow-tap min-h-[44px] w-full whitespace-nowrap rounded-xl px-4 text-[14px] font-bold disabled:opacity-50",
                          children: T(
                            "Add to my application",
                            "Agregar a mi solicitud",
                          ),
                        }),
                      ],
                    }),
                  ],
                }),
            ],
          },
          k,
        );
      }),
      OWPL.some(([k]) => {
        const p = (px[k] || {}).p;
        return !!p && p.status === "pending_review";
      }) && owLocked() &&
        a.jsx("p", {
          role: "status",
          "data-ow": "platform-review-note",
          className: "mt-2 text-[13px] leading-snug opacity-80",
          children: T(
            "A person on our team is reviewing your screens. This updates here by itself.",
            "Una persona de nuestro equipo está revisando sus pantallas. Esto se actualiza solo.",
          ),
        }),
    ],
  });
}
/* pho1 (Lee, 23 Dec 19:39): one upload per part of the car. The order never changes: the server and the review read it by place. */
const OWSL = {
    o: [
      ["front", "Front", "Frente", "The whole front", "Todo el frente", "M4 15v-3l2-5h12l2 5v3zM4 15v2.500M20 15v2.500M7 12.500h1.500M15.500 12.500H17M10 15h4"],
      ["back", "Back", "Atrás", "The whole back, plate showing", "Toda la parte de atrás, con la placa", "M4 15v-4l2-4h12l2 4v4zM4 15v2.500M20 15v2.500M6 11h1.500M16.500 11H18M9.500 13h5"],
      ["left", "Driver's side", "Lado del conductor", "The whole side", "Todo el lado", "M2.500 15v-3l4-1 3-4h6l3 4 3 1v3zM7 17a1.700 1.700 0 1 0 0-3.400A1.700 1.700 0 0 0 7 17ZM17 17a1.700 1.700 0 1 0 0-3.400 1.700 1.700 0 0 0 0 3.400Z"],
      ["right", "Passenger side", "Lado del pasajero", "The whole side", "Todo el lado", "M21.500 15v-3l-4-1-3-4h-6l-3 4-3 1v3zM7 17a1.700 1.700 0 1 0 0-3.400A1.700 1.700 0 0 0 7 17ZM17 17a1.700 1.700 0 1 0 0-3.400 1.700 1.700 0 0 0 0 3.400Z"],
      ["plate", "License plate", "Placa", "Close up. Only our team sees this one.", "De cerca. Solo la ve nuestro equipo.", "M3 7.500h18v9H3zM7 10.500v3M10 10.500v3M14 10.500v3M17 10.500v3"],
    ],
    i: [
      ["dash", "Dashboard", "Tablero", "Steering wheel and dashboard", "Timón y tablero", "M12 20a8 8 0 1 0 0-16 8 8 0 0 0 0 16ZM12 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM4.200 11h5.900M13.900 11h5.900M12 14v6"],
      ["seat1", "Front seats", "Asientos de adelante", "Both seats", "Los dos asientos", "M7 4h4v9H7zM7 13l-1 5h7l-2-5M15 4h3v9"],
      ["seat2", "Back seats", "Asientos de atrás", "Where passengers sit", "Donde van los pasajeros", "M4 6h16v7H4zM3 13h18v5H3zM12 6v12"],
      ["trunk", "Trunk (optional)", "Baúl (opcional)", "If passengers can use it", "Si los pasajeros pueden usarlo", "M4 11 7 5h10l3 6M4 11h16v7H4zM10 14.500h4"],
    ],
  },
  owFill = (v, n) => Array.from({ length: n }, (_, k) => (v && v[k]) || "");
function OwShot({ s, url, lang, busy, wide, up, del }) {
  const [src, setSrc] = l.useState(url),
    tried = l.useRef(!1),
    name = t(lang, s[1], s[2]);
  l.useEffect(() => {
    setSrc(url);
    tried.current = !1;
  }, [url]);
  /* a saved draft can outlive its short link: ask for a new one once */
  const again = async () => {
    const m = /\/ride-vehicle-photos\/([^?#]+)/.exec(url || "");
    if (tried.current || !m) return setSrc("");
    tried.current = !0;
    try {
      const { data: d } = await OWSB.storage.from("ride-vehicle-photos").createSignedUrl(decodeURIComponent(m[1]), 3600);
      setSrc((d && d.signedUrl) || "");
    } catch {
      setSrc("");
    }
  };
  return a.jsxs("div", {
    "data-ow": "shot-" + s[0],
    "data-has": url ? "1" : "0",
    style: { position: "relative", gridColumn: wide ? "1 / -1" : void 0, minWidth: 0 },
    children: [
      a.jsxs("label", {
        className: "ow-tap",
        style: { position: "relative", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 4, width: "100%", aspectRatio: wide ? "2.6 / 1" : "4 / 3", borderRadius: 18, overflow: "hidden", cursor: "pointer", textAlign: "center", padding: url ? 0 : "8px 6px", background: "rgba(128,134,146,.14)", border: url ? "2px solid #0e8177" : "2px dashed rgba(128,134,146,.65)" },
        children: [
          a.jsx("input", { type: "file", accept: "image/*", className: "sr-only", "aria-label": (url ? t(lang, "Change photo: ", "Cambiar foto: ") : t(lang, "Add photo: ", "Agregar foto: ")) + name, disabled: busy, onChange: (ev) => { const f = ev.target.files && ev.target.files[0]; ev.target.value = ""; f && up(f); } }),
          url && src
            ? a.jsx("img", { src, alt: "", onError: () => void again(), style: { position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" } })
            : a.jsx("svg", { width: 34, height: 34, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", style: { opacity: 0.75 }, children: a.jsx("path", { d: s[5] }) }),
          busy ? a.jsx("span", { role: "status", style: { position: "absolute", inset: 0, display: "grid", placeItems: "center", background: "rgba(11,15,26,.6)", color: "#fff", fontSize: 13.5, fontWeight: 700 }, children: t(lang, "Uploading…", "Subiendo…") }) : null,
          url ? null : a.jsx("span", { className: "text-[11.5px] leading-snug", style: { opacity: 0.75, textWrap: "balance" }, children: t(lang, s[3], s[4]) }),
        ],
      }),
      url && !busy ? a.jsx("button", { type: "button", "data-ow": "shot-del", "aria-label": t(lang, "Remove photo: ", "Quitar foto: ") + name, onClick: del, style: { position: "absolute", top: 0, right: 0, width: 48, height: 48, padding: 0, border: 0, background: "none", display: "grid", placeItems: "center" }, children: a.jsx("span", { "aria-hidden": "true", style: { width: 30, height: 30, borderRadius: 99, background: "rgba(11,15,26,.72)", color: "#fff", fontSize: 18, lineHeight: "29px" }, children: "×" }) }) : null,
      a.jsxs("p", { className: "mt-1.5 text-[13.5px] font-bold leading-tight", style: { display: "flex", gap: 6, alignItems: "center" }, children: [url ? a.jsx("span", { "aria-hidden": "true", style: { flex: "0 0 auto", width: 16, height: 16, borderRadius: 99, background: "#0e8177", color: "#fff", fontSize: 10.5, fontWeight: 900, display: "grid", placeItems: "center" }, children: "✓" }) : null, a.jsx("span", { children: name })] }),
    ],
  });
}
function OwShots({ g, v, set, lang }) {
  const [bz, setBz] = l.useState({}),
    [er, setEr] = l.useState(null),
    live = l.useRef(!0);
  l.useEffect(() => {
    live.current = !0;
    return () => {
      live.current = !1;
    };
  }, []);
  const put = (k, u) => set((q) => { const n = owFill(q, OWSL[g].length); n[k] = u; return n; }),
    up = async (k, f) => {
      setEr(null);
      const x = (f.name.split(".").pop() || "").toLowerCase();
      if (!["jpg", "jpeg", "png", "webp", "heic", "heif"].includes(x)) return setEr(t(lang, "Use a JPG, PNG, WEBP or HEIC photo.", "Use una foto JPG, PNG, WEBP o HEIC."));
      if (f.size > 26214400) return setEr(t(lang, "That photo is over 25 MB. Use a smaller one.", "Esa foto pesa más de 25 MB. Use una más liviana."));
      setBz((q) => ({ ...q, [k]: !0 }));
      let r;
      try {
        const { data: me } = await OWSB.auth.getUser();
        r = await OWUP(f, me.user.id, "car", { bucket: "ride-vehicle-photos", signedSeconds: 3600 });
      } catch {
        r = { error: 1 };
      }
      if (!live.current) return;
      setBz((q) => ({ ...q, [k]: !1 }));
      r && r.url ? put(k, r.url) : setEr(t(lang, "That photo did not upload. Try again.", "Esa foto no subió. Intente de nuevo."));
    };
  return a.jsxs(a.Fragment, { children: [
    a.jsx("div", { style: { display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(0,1fr)", gap: "14px 10px" }, children: OWSL[g].map((s, k) => a.jsx(OwShot, { s, url: v[k] || "", lang, busy: !!bz[k], wide: s[0] === "plate", up: (f) => void up(k, f), del: () => put(k, "") }, s[0])) }),
    er ? a.jsx("p", { role: "alert", className: "mt-2 text-[13.5px] font-bold text-rose-600 dark:text-rose-300", children: er }) : null,
  ] });
}
const 
  Z = 8;
function X(e, o) {
  switch (o) {
    case "not_a_car":
      return t(
        e,
        "We couldn't see a car in these photos.",
        "No pudimos ver un carro en estas fotos.",
      );
    case "edited":
      return t(
        e,
        "These photos look edited. Send photos straight from your camera.",
        "Estas fotos parecen editadas. Envíe fotos tomadas directamente con su cámara.",
      );
    case "same_photo":
      return t(
        e,
        "Some photos are the same. Take each one from a different side.",
        "Algunas fotos son iguales. Tome cada una desde un lado distinto.",
      );
    case "make_model":
      return t(
        e,
        "The car in the photos doesn't look like the make and model above.",
        "El carro de las fotos no parece de la marca y el modelo de arriba.",
      );
    case "colour":
      return t(
        e,
        "The color in the photos doesn't match the color above.",
        "El color de las fotos no coincide con el color de arriba.",
      );
    case "plate_not_visible":
      return t(
        e,
        "Add a photo where the plate can be read.",
        "Agregue una foto donde se pueda leer la placa.",
      );
    case "plate_mismatch":
      return t(
        e,
        "The plate in the photos doesn't match the plate above.",
        "La placa de las fotos no coincide con la placa de arriba.",
      );
    case "need_inside_and_outside":
      return t(
        e,
        "Add at least one photo from outside and one of the seats inside.",
        "Agregue al menos una foto por fuera y una de los asientos por dentro.",
      );
    case "too_many_attempts":
      return t(
        e,
        "You've tried five times today. Try again tomorrow.",
        "Ya lo intentó cinco veces hoy. Intente de nuevo mañana.",
      );
    default:
      return t(
        e,
        "We couldn't decide from these photos.",
        "No pudimos decidir con estas fotos.",
      );
  }
}
function ee({ car: e, lang: o, onApproved: g, held: owHeld, locked: owLkd }) {
  /* drv2: an edited car needs photos of the car as it is now. owNew = the driver asked to send new ones, or the server says the ones it has are stale. */
  const [owNw, owSetNw] = l.useState(!1),
    [, owB] = l.useState(0);
  l.useEffect(() => {
    const f = () => owB((x) => x + 1);
    OWA.subs.add(f);
    return () => {
      OWA.subs.delete(f);
    };
  }, []);
  const owNew = !owLkd && (owNw || (!e.owDraft && owCarFresh())),
    owNR = l.useRef(owNew);
  owNR.current = owNew;
  /* while an approved driver edits, the photo state is the draft's, never the old approved check */
  const owRdT = (id) => (e.owDraft ? Promise.resolve(OWA.s && OWA.s.draft && Array.isArray(OWA.s.draft.photos) ? { id: "draft", status: "needs_review", reason: null } : null) : owRdTR(id));
  const [c, m] = l.useState(!1),
    [rS, p] = l.useState(() => owPhGet(e.id, "o")),
    [i, v] = l.useState(null),
    [x, d] = l.useState(!1),
    [N, h] = l.useState(null),
    [iS, owSetIn] = l.useState(() => owPhGet(e.id, "i")),
    r = rS.filter(Boolean),
    owIn = iS.filter(Boolean),
    owFull = r.length === 5 && !!(iS[0] && iS[1] && iS[2]),
    [owRv, owSetRv] = l.useState(!1),
    owW = l.useRef(0),
    owA = l.useRef(0),
    [owUnk, owSetUnk] = l.useState(!1),
    [owCf, owSetCf] = l.useState(!1),
    owEl = l.useRef(!1),
    owRes = l.useRef(null),
    owHR = l.useRef(!1),
    [owPd, owSetPd] = l.useState(() => owPendGet(e.id));
  owHR.current = !!owHeld;
  const owN8 = r.length + (iS[0] ? 1 : 0) + (iS[1] ? 1 : 0) + (iS[2] ? 1 : 0);
  const owRdy =
      !x && !owRv && !owUnk && !owHeld && !owPd && owCf && owFull,
    owRvw = (i == null ? void 0 : i.status) === "needs_review" && !owNew;
  l.useEffect(() => {
    owPhSet(e.id, rS, iS);
  }, [rS, iS]);
  l.useEffect(() => {
    OWRS("car", {
      /* the ordered photo identities and the vehicle/owner are part of what was authorized, not just the counts */
      sig: [
        owRdy,
        x,
        owRvw,
        !!owPd,
        owUnk || !!owHeld,
        owRv,
        r.length,
        owIn.length,
        e.id,
        e.owner_id || "",
        r.map(String).join(","),
        owIn.map(String).join(","),
      ].join("|"),
      vid: e.id,
      ready: owRdy,
      busy: x || owRv,
      review: owRvw,
      pend: !!owPd,
      unk: owUnk || !!owHeld,
      out: r.length,
      ins: owIn.length,
      send: async () => {
        owRes.current = null;
        await w();
        return owRes.current;
      },
    });
  });
  l.useEffect(
    () => () => {
      OWRS("car", null);
    },
    [],
  );
  if (
    (l.useEffect(() => {
      const s = document.querySelector('[data-ow="ride-car-photos"]');
      if (!s) return;
      const ok = owEl.current;
      s.querySelectorAll('input[type="file"]').forEach((i) => {
        ok
          ? i.getAttribute("data-ow-g") === "1" &&
            (i.removeAttribute("data-ow-g"),
            (() => {
              const k = Object.keys(i).find(
                  (x) => x.indexOf("__reactProps$") === 0,
                ),
                d = k ? !!i[k].disabled : !0;
              ((i.disabled = d), i.removeAttribute("aria-disabled"));
            })())
          : ((i.disabled = !0),
            i.setAttribute("aria-disabled", "true"),
            i.setAttribute("data-ow-g", "1"));
      });
    }),
    l.useEffect(() => {
      const s = document.querySelector('[data-ow=\"ride-car-photos\"]');
      if (!s || typeof MutationObserver !== "function") return;
      const fx = () => {
        owEl.current ||
          s.querySelectorAll('input[type=\"file\"]').forEach((i) => {
            (i.disabled || (i.disabled = !0),
              i.setAttribute("aria-disabled", "true"),
              i.setAttribute("data-ow-g", "1"));
          });
      };
      const mo = new MutationObserver(fx);
      mo.observe(s, {
        subtree: !0,
        childList: !0,
        attributes: !0,
        attributeFilter: ["disabled"],
      });
      fx();
      return () => mo.disconnect();
    }),
    l.useEffect(() => {
      let u = !0;
      return (
        J().then(() => {
          /* lic1: people review every car, so a failed settings call must not hide the only way to add photos */
          u && m(!0);
        }),
        () => {
          u = !1;
        }
      );
    }, []),
    l.useEffect(() => {
      if (!c) return;
      let u = !0;
      owSetCf(!1);
      const t0 = ++owW.current;
      return (
        owRdT(e.id).then(
          (j) => {
            u && owGot(t0, j);
          },
          () => {
            u && owA.current === 0 && owSetUnk(!0);
          },
        ),
        () => {
          u = !1;
        }
      );
    }, [c, e.id, e.owDraft ? e.owPhotos : 0]),
    !c)
  )
    return null;
  function owGot(n, j) {
    if (n > owA.current) {
      owA.current = n;
      const pn = owPendGet(e.id);
      if (pn && !(j && j.id && j.id !== pn.prev)) {
        owSetPd(pn);
        owSetUnk(!1);
        owSetCf(!0);
        return;
      }
      pn &&
        (owPendSet(e.id, null), owSetPd(null), (owSub = { sig: "", key: "" }));
      v(j);
      owSetUnk(!1);
      owSetCf(!0);
      j &&
        ((j.status === "needs_review" && !owNR.current) || j.status === "rejected") &&
        (p([]), owSetIn([]));
      pn && j && j.status === "approved" && g();
    }
  }
  function owGd() {
    return owEl.current === !0;
  }
  function owBlk(e) {
    owGd() || (e.stopPropagation(), e.preventDefault());
  }
  /* a photo list change is applied only while the section is open for THIS car right now (an upload that finished during a hold is dropped) */
  const owGp = (f) => (nv) => {
    if (owEl.current === !0) f(nv);
  };
  function owChk() {
    const n = ++owW.current;
    (owSetRv(!0),
      h(null),
      owRdT(e.id)
        .then(
          (j) => owGot(n, j),
          () => {
            owPendGet(e.id)
              ? h(
                  t(
                    o,
                    "Still can't reach the check. Try again in a moment.",
                    "Aún no se puede conectar con la revisión. Intente de nuevo en un momento.",
                  ),
                )
              : owA.current === 0 && owSetUnk(!0);
          },
        )
        .then(() => owSetRv(!1)));
  }
  async function w(pr) {
    const rs = pr && pr.key ? pr : null;
    if (
      rs
        ? x || owRv || owHR.current
        : !owGd() ||
          x ||
          owRv ||
          owUnk ||
          owHR.current ||
          owPd ||
          !owCf ||
          !owFull
    )
      return;
    const ph = rs ? rs.ph : r.concat(owIn),
      out = rs ? rs.out : r.length,
      key = rs ? rs.key : owKey(ph.join("|") + "#" + out),
      rec = rs || {
        key,
        ph,
        out,
        prev: i ? i.id || i.check_id || null : null,
        since: Date.now(),
      },
      MS = t(
        o,
        "The check isn't answering right now. Try again in a moment.",
        "La revisión no responde en este momento. Intente de nuevo en un momento.",
      );
    (owRes.current = null, d(!0), h(null));
    owPendSet(e.id, rec);
    owSetPd(rec);
    try {
      const u = await owCheck(ph, out, key);
      owRes.current = { ok: u.status !== "error", status: u.status };
      owPendSet(e.id, null);
      owSetPd(null);
      owA.current = ++owW.current;
      owSetUnk(!1);
      owSetCf(!0);
      owSetNw(!1);
      v(u);
      window.dispatchEvent(new Event("ow:car-saved"));
      (u.status === "needs_review" ||
        (u.status === "rejected" && u.reason !== "too_many_attempts")) &&
        (p([]), owSetIn([]));
      u.status === "approved" ? g() : u.status === "error" && (owSubm || h(MS));
    } catch (er) {
      if (er && er.definite) {
        owPendSet(e.id, null);
        owSetPd(null);
        owSubm || h(MS);
      } else {
        owSubm || h(MS);
        owSetRv(!0);
        const t1 = ++owW.current;
        owRdT(e.id)
          .then(
            (j) => owGot(t1, j),
            () => {},
          )
          .then(() => owSetRv(!1));
      }
    } finally {
      d(!1);
    }
  }
  const y = (i == null ? void 0 : i.status) === "needs_review" && !owNew,
    owOk = owCf && !owUnk && !owHeld && !owRv && !y && !owPd;
  owEl.current = owOk;
  const owDk = (el) =>
    a.jsx("fieldset", {
      disabled: !owOk,
      inert: owOk ? void 0 : "",
      "aria-disabled": !owOk,
      "aria-busy": !owOk,
      "data-ow-guard": owOk ? "open" : "closed",
      className: "m-0 min-w-0 border-0 p-0 disabled:opacity-60",
      onChangeCapture: owBlk,
      onInputCapture: owBlk,
      onClickCapture: owBlk,
      onDropCapture: owBlk,
      onPasteCapture: owBlk,
      onDragOverCapture: owBlk,
      children: el,
    });
  return a.jsxs("section", {
    className: "card mt-3 !p-4",
    "data-ow": "ride-car-photos",
    children: [
      !y && a.jsx("p", {
        className: "mt-1 text-[13px] leading-snug opacity-70",
        children: t(
          o,
          "Passengers see these photos on your page once we approve you. Clean your car inside and out and use good light. You can add more photos to your profile later.",
          "Los pasajeros ven estas fotos en su página cuando lo aprobemos. Limpie su carro por dentro y por fuera y use buena luz. Luego puede agregar más fotos en su perfil.",
        ),
      }),
      y &&
        a.jsxs("div", {
          "data-ow": "ride-car-photos-in",
          className:
            "mt-3 rounded-xl bg-teal/10 p-3 text-[13px] font-semibold leading-snug",
          "aria-live": "polite",
          children: [
            owLkd
              ? t(o, "We have your photos. They are part of your review.", "Ya tenemos sus fotos. Hacen parte de su revisión.")
              : owHas() && OWA.s.status === "submitted" ? t(o, "Photos in review.", "Fotos en revisión.") : t(o, "Photos saved. We review them after you submit.", "Fotos guardadas. Las revisamos después de que envíe."),
            owLkd ? null : a.jsx("button", { type: "button", "data-ow": "ride-car-photos-new", onClick: () => owSetNw(!0), className: "ow-tap mt-1 block min-h-[44px] text-left text-[13.5px] font-bold underline underline-offset-4", children: t(o, "Send new photos", "Enviar fotos nuevas") }),
          ],
        }),
      (i == null ? void 0 : i.status) === "rejected" &&
        a.jsx("p", {
          role: "alert",
          className:
            "mt-3 rounded-xl bg-rose-500/10 p-3 text-[13px] font-semibold leading-snug",
          children:
            X(o, i.reason) +
            " " +
            t(
              o,
              "Add your photos again.",
              "Agregue sus fotos de nuevo.",
            ),
        }),
      owUnk &&
        a.jsxs("div", {
          role: "status",
          className:
            "mt-3 rounded-xl bg-amber-500/10 p-3 text-[13px] font-semibold leading-snug",
          children: [
            t(
              o,
              "We couldn't confirm the status of your photos. Check again before sending more.",
              "No pudimos confirmar el estado de sus fotos. Revise de nuevo antes de enviar más.",
            ),
            a.jsx("button", {
              type: "button",
              onClick: owChk,
              disabled: owRv,
              className:
                "btn-secondary mt-2 min-h-[44px] w-full disabled:opacity-50",
              children: owRv
                ? t(o, "Checking…", "Revisando…")
                : t(o, "Check again", "Revisar de nuevo"),
            }),
          ],
        }),
      owPd &&
        a.jsxs("div", {
          role: "status",
          "data-ow": "ride-car-pending",
          className:
            "mt-3 rounded-xl bg-amber-500/10 p-3 text-[13px] font-semibold leading-snug",
          children: [
            t(
              o,
              "We sent your photos but didn't get the answer. Check again. If it still isn't there, retry: they won't be counted twice.",
              "Enviamos sus fotos pero no recibimos la respuesta. Revise de nuevo. Si aún no aparece, reintente: no se contarán dos veces.",
            ),
            a.jsxs("div", {
              className: "mt-2 flex gap-2",
              children: [
                a.jsx("button", {
                  type: "button",
                  "data-ow": "ride-car-check-again",
                  onClick: owChk,
                  disabled: owRv || x,
                  className:
                    "btn-secondary min-h-[44px] flex-1 disabled:opacity-50",
                  children: owRv
                    ? t(o, "Checking…", "Revisando…")
                    : t(o, "Check again", "Revisar de nuevo"),
                }),
                a.jsx("button", {
                  type: "button",
                  "data-ow": "ride-car-retry",
                  onClick: () => void w(owPd),
                  disabled: owRv || x,
                  className:
                    "btn-primary min-h-[44px] flex-1 disabled:opacity-50",
                  children: x
                    ? t(o, "Sending…", "Enviando…")
                    : t(o, "Retry", "Reintentar"),
                }),
              ],
            }),
          ],
        }),
      !y &&
        a.jsxs(a.Fragment, {
          children: [
            !owOk &&
              !owUnk &&
              !owPd &&
              a.jsx("p", {
                role: "status",
                "data-ow": "ride-car-checking",
                className: "mt-3 text-[13px] font-semibold opacity-70",
                children: t(o, "Checking photos…", "Revisando fotos…"),
              }),
            a.jsxs("div", {
              className: "mt-3",
              "data-ow": "ride-car-outside",
              children: [
                a.jsx("h3", {
                  className: "mb-2 text-[14px] font-extrabold",
                  children:
                    t(o, "Outside", "Por fuera"),
                }),
                owDk(
                  a.jsx(OwShots, { g: "o", v: rS, set: owGp(p), lang: o }),
                ),
              ],
            }),
            a.jsxs("div", {
              className: "mt-4",
              "data-ow": "ride-car-inside",
              children: [
                a.jsx("h3", {
                  className: "mb-2 text-[14px] font-extrabold",
                  children:
                    t(o, "Inside", "Por dentro"),
                }),
                owDk(
                  a.jsx(OwShots, { g: "i", v: iS, set: owGp(owSetIn), lang: o }),
                ),
              ],
            }),
            N &&
              a.jsx("p", {
                role: "alert",
                className:
                  "mt-2 text-sm font-bold text-rose-600 dark:text-rose-300",
                children: N,
              }),
            a.jsx("p", {
              role: "status",
              "data-ow": "ride-car-photos-count",
              className: "mt-3 text-[13px] font-semibold opacity-80",
              children:
                x || owRv
                  ? t(o, "Checking photos…", "Revisando fotos…")
                  : owFull
                    ? t(
                        o,
                        "Photos added. They go in when you submit.",
                        "Fotos agregadas. Van con su solicitud cuando la envíe.",
                      )
                    : t(
                        o,
                        owN8 + " of 8 photos added",
                        owN8 + " de 8 fotos agregadas",
                      ),
            }),
            a.jsx("p", {
              className: "mt-2 text-[12px] leading-snug opacity-55",
              children: t(
                o,
                "Our team compares the photos with your car's details before anyone sees them.",
                "Nuestro equipo compara las fotos con los datos de su carro antes de que alguien las vea.",
              ),
            }),
          ],
        }),
    ],
  });
}
export { ie as default };
