import sys
SRC=sys.argv[1]; OUT=sys.argv[2]
def rd(n): return open(f"{SRC}/{n}").read()
def sub(s,old,new,cnt=1,label=""):
    c=s.count(old)
    if c!=cnt: raise SystemExit(f"ANCHOR {label or old[:70]!r}: expected {cnt} got {c}")
    return s.replace(old,new)

# ===================== OwCarKit: owAttSet returns a typed outcome =====================
k=rd("OwCarKit-Car3.js")
i0=k.index("export async function owAttSet(uid, k, att) {")
i1=k.index("export async function owAttClear(uid, k, key) {")
k=k[:i0]+'''/* Records the unresolved send attempt inside this platform's draft record.
   Returns {s, key}: "committed" (written now), "existing" (an attempt for the same files is already stored and is reused),
   "nodraft" (the draft record is gone or was replaced, so the attempt must not be used) or "failed" (storage did not write). */
export async function owAttSet(uid, k, att) {
  if (!uid || !k || !att || !att.key) return { s: "failed", key: "" };
  try {
    const db = await idb();
    try {
      const tx = db.transaction(PS, "readwrite");
      const os = tx.objectStore(PS);
      const cur = await rq(os.get(pkey(uid, k)));
      if (!cur) {
        await txd(tx);
        return { s: "nodraft", key: "" };
      }
      if (cur.att && cur.att.key && cur.att.sig === att.sig) {
        await txd(tx);
        return { s: "existing", key: cur.att.key };
      }
      os.put({ ...cur, att: { key: att.key, sig: att.sig } }, pkey(uid, k));
      await txd(tx);
      return { s: "committed", key: att.key };
    } finally {
      db.close();
    }
  } catch {
    return { s: "failed", key: "" };
  }
}
'''+k[i1:]
open(f"{OUT}/OwCarKit-Car4.js","w").write(k)

# ===================== Home: a settled empty stays empty on a refresh failure =====================
h=rd("Home-Car3.js")
h=sub(h,'./OwCarKit-Car3.js','./OwCarKit-Car4.js',1,"home kit import")
h=sub(h,'''            owSetCx((p) =>
              p.u === uid && p.s === "found"
                ? { u: uid, s: "found", v: p.v, stale: !0 }
                : { u: uid, s: "err", v: null },
            );''','''            /* existence and availability are separate: a settled answer (found OR empty) for this owner survives a failed refresh.
               Only an owner with no settled answer yet is "err", and only then may the legacy read stand in. */
            owSetCx((p) =>
              p.u === uid && (p.s === "found" || p.s === "empty")
                ? { u: uid, s: p.s, v: p.v, stale: !0 }
                : { u: uid, s: "err", v: null },
            );''',1,"home err")
open(f"{OUT}/Home-Car4.js","w").write(h)

# ===================== Vehicle =====================
v=rd("Vehicle-Car3.js")
v=sub(v,'./OwCarKit-Car3.js','./OwCarKit-Car4.js',1,"veh kit import")

# --- module level: unresolved removal store + exact-id delete
v=sub(v,'''const OWCLS = [...CL, "bus"];''','''/* Unresolved car removal, shared by the My car page and the Send card. Only "unknown" is stored: it blocks conflicting writes. */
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
   different row. Returns how many rows it removed. Throws when the delete failed and the car may still be there. */
async function owDelCar(uid, id) {
  if (!uid || !id) throw new Error("no target");
  const { data: r, error: er } = await OWSB.from("ride_vehicles").delete().eq("owner_id", uid).eq("id", id).select("id");
  if (er) {
    if (/^([0-9A-Z]{5}|PGRST\\d{3})$/.test(er.code ?? "")) throw er;
    const cur = await E(uid);
    if (cur && cur.id === id) throw er;
  }
  try {
    localStorage.removeItem("ow_ride_cls_" + uid);
  } catch {}
  return Array.isArray(r) ? r.length : -1;
}
const OWCLS = [...CL, "bus"];''',1,"module store")

# --- block 1: attempt key must be durably committed before any remote action
v=sub(v,'''    const pk2 = await OWAS(o, k, { sig: sg, key: key });
    if (pk2) key = pk2;
    keyR.current[k] = { sig: sg, key: key };''','''    const pk2 = await OWAS(o, k, { sig: sg, key: key });
    if (pk2.s !== "committed" && pk2.s !== "existing") {
      /* nothing is uploaded or submitted unless this attempt is safely stored first, so a reload can never start a second one */
      setErr(
        k,
        pk2.s === "nodraft"
          ? T(
              "Your saved pictures changed. Nothing was sent. Check them and press Send again.",
              "Sus fotos guardadas cambiaron. No se envió nada. Revíselas y oprima Enviar de nuevo.",
            )
          : T(
              "We couldn't save this send safely on your phone. Nothing was sent. Press Send again.",
              "No pudimos guardar este envío de forma segura en su teléfono. No se envió nada. Oprima Enviar de nuevo.",
            ),
      );
      sinf.current[k] = false;
      outR.current[k] = { t: "notsent" };
      return outR.current[k];
    }
    key = pk2.key;
    keyR.current[k] = { sig: sg, key: key };''',1,"attempt")

# --- block 3: removal
v=sub(v,'''    rmR = l.useRef(!1),''','''    rmR = l.useRef(!1),
    rmT = l.useRef(null),
    owRmEff = l.useEffect(() => () => owRmSet(null, null), []),''',1,"rmT")
i0=v.index("  const owGone = () =>")
i1=v.index("  const b = (s, n, f = {}) =>")
v=v[:i0]+'''  /* RMK: null | "present" (the server says the car is still saved) | "unknown" (we could not tell). Only "unknown" blocks other writes. */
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
    (v(!0), setRME(null), owRMK(null));
    try {
      let n = -1,
        okD = !0;
      try {
        n = await owDelCar(o, tid);
      } catch {
        okD = !1;
      }
      if (okD && n !== 0) owGone();
      else {
        /* the delete failed (it may have committed while the reply was lost), or it matched no row: ask the server what is there now */
        let st = "unknown",
          cur = null;
        try {
          cur = await E(o);
          st = !cur ? "missing" : cur.id === tid ? "present" : "other";
        } catch {}
        if (st === "missing") owGone();
        else if (st === "other") owOther(cur);
        else if (st === "present") (owRMK("present"), setRME(owStillTxt()));
        else (owRMK("unknown"), setRME(owUnkTxt()));
      }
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
      try {
        cur = await E(o);
      } catch {
        owRMK("unknown");
        setRME(owUnkTxt());
        return;
      }
      if (!cur) owGone();
      else if (tid && cur.id !== tid) owOther(cur);
      else (owRMK("present"), setRME(owStillTxt()));
    } finally {
      rmR.current = !1;
      v(!1);
    }
  }
  const owUnk = RMK === "unknown";
'''+v[i1:]

# Keep: close the dialog, but an unresolved removal stays visible and blocking
v=sub(v,'''                    onClick: () => (setRME(null), y(!1)),''','''                    onClick: () => (owUnk ? y(!1) : (setRME(null), owRMK(null), y(!1))),''',1,"keep")

# persistent unresolved-removal notice above the page content (when the dialog is closed)
v=sub(v,'''        a.jsx(D, { children: t(e, "My car", "Mi carro") }),
        c === void 0''','''        a.jsx(D, { children: t(e, "My car", "Mi carro") }),
        owUnk && !w && c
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
        c === void 0''',1,"banner")

# block conflicting writes: edit, save, class request, send
v=sub(v,'''                onEdit: () => {
                  (p(k(c)), setOWED(!0), d(null), h(!1));
                },''','''                locked: owUnk,
                onEdit: () => {
                  if (owUnk) return;
                  (p(k(c)), setOWED(!0), d(null), h(!1));
                },''',1,"onEdit")
v=sub(v,'function OwSummary({ e, c, MK, N, onEdit }) {','function OwSummary({ e, c, MK, N, onEdit, locked }) {',1,"summary sig")
v=sub(v,'''        "data-ow": "ride-car-edit",
        onClick: onEdit,''','''        "data-ow": "ride-car-edit",
        disabled: !!locked,
        onClick: onEdit,''',1,"edit btn")
v=sub(v,'''    if ((s == null || s.preventDefault(), i)) return;''','''    if ((s == null || s.preventDefault(), i)) return;
    if (owUnk) return;''',1,"save guard")
v=sub(v,'''        c && a.jsx(OwReq, { e: e, c: c, o: o }, "ow-req"),''','''        c && a.jsx("div", owUnk ? { inert: "", "aria-disabled": "true", "data-ow": "ride-req-locked", style: { opacity: 0.5 }, children: a.jsx(OwReq, { e: e, c: c, o: o }) } : { children: a.jsx(OwReq, { e: e, c: c, o: o }) }, "ow-req"),''',1,"req lock")

# Send card
v=sub(v,'''    blocked = !!(car && (car.pend || car.unk)),''','''    rmBlk = owRmGet(uid, c.id),
    blocked = !!(car && (car.pend || car.unk)) || rmBlk,''',1,"apply blocked")
v=sub(v,'''  async function run() {
    if (inf.current) return;
    const A0 = OWREG.apps;''','''  async function run() {
    if (inf.current) return;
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
    const A0 = OWREG.apps;''',1,"run guard")
v=sub(v,'''      a.jsx("button", {
        type: "button",
        "data-ow": "ride-apply-send",''','''      rmBlk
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
      a.jsx("button", {
        type: "button",
        "data-ow": "ride-apply-send",''',1,"blocked msg")
open(f"{OUT}/Vehicle-Car4.js","w").write(v)
print("ok")
