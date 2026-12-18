import sys
SRC=sys.argv[1]; OUT=sys.argv[2]
def rd(n): return open(f"{SRC}/{n}").read()
def sub(s,old,new,cnt=1,label=""):
    c=s.count(old)
    if c!=cnt: raise SystemExit(f"ANCHOR {label or old[:70]!r}: expected {cnt} got {c}")
    return s.replace(old,new)

# ============ OwCarKit: the attempt reservation compares the durable revision and file signature in ONE transaction ============
k=rd("OwCarKit-Car4.js")
k=sub(k,'''      const rec = { ...owEnc(m), rev };
      if (cur && cur.att && cur.att.key && sg && cur.att.sig === sg) rec.att = cur.att;''','''      const rec = { ...owEnc(m), rev, sg: sg || "" };
      if (cur && cur.att && cur.att.key && sg && cur.att.sig === sg) rec.att = cur.att;''',1,"draftput sg")
i0=k.index("/* Records the unresolved send attempt inside this platform's draft record.")
i1=k.index("export async function owAttClear(uid, k, key) {")
k=k[:i0]+'''/* The durable revision this tab last wrote or read for one platform's draft ("" when unknown). */
export const owDraftRev = (uid, k) => (memoRev[uid] || {})[k] || "";
/* Reserves the unresolved send attempt inside this platform's draft record, with a COMPARE in the same transaction:
   the record that is stored right now must still be the one the sender means (same file signature, and the same durable revision
   when the sender knows it). Returns {s, key}:
   "committed" (written now), "existing" (an attempt for the same files is already stored and is reused),
   "stale" (a newer or different draft is stored: nothing is written and the newer draft is untouched),
   "nodraft" (no draft record) or "failed" (storage did not answer or did not write). */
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
      /* compare step: the stored draft must be exactly what the sender saw */
      if ((att.rev && cur.rev && cur.rev !== att.rev) || (cur.sg && att.sig && cur.sg !== att.sig)) {
        await txd(tx);
        return { s: "stale", key: "" };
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
open(f"{OUT}/OwCarKit-Car5.js","w").write(k)

# ============ Home: only the kit import changes ============
h=rd("Home-Car4.js")
h=sub(h,'./OwCarKit-Car4.js','./OwCarKit-Car5.js',1,"home kit import")
open(f"{OUT}/Home-Car5.js","w").write(h)

# ============ Vehicle ============
v=rd("Vehicle-Car4.js")
v=sub(v,'./OwCarKit-Car4.js','./OwCarKit-Car5.js',1,"vehicle kit import")
v=sub(v,"  owAttSet as OWAS,\n","  owAttSet as OWAS,\n  owDraftRev as OWRV,\n",1,"import rev")

# --- owDelCar: never swallow an error; the caller reconciles ---
i0=v.index("/* Removes exactly one car: the filter carries BOTH the owner and the exact vehicle id")
i1=v.index("const OWCLS = [...CL, \"bus\"];")
v=v[:i0]+'''/* Removes exactly one car: the filter carries BOTH the owner and the exact vehicle id, so one atomic DELETE can never take a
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
  const isPg = (er) => /^([0-9A-Z]{5}|PGRST\\d{3})$/.test(String((er && er.code) ?? ""));
  const exId = ex && ex.id ? ex.id : "";
  let er = null,
    n = 0,
    savedId = "";
  try {
    if (exId) {
      const q = await OWSB.from("ride_vehicles").update(a).eq("owner_id", uid).eq("id", exId).select("id");
      er = q.error;
      n = Array.isArray(q.data) ? q.data.length : 0;
      savedId = exId;
    } else {
      const q = await OWSB.from("ride_vehicles").insert({ ...a, owner_id: uid }).select("id");
      er = q.error;
      n = Array.isArray(q.data) ? q.data.length : 0;
      savedId = n && q.data[0] ? q.data[0].id : "";
    }
  } catch (x) {
    er = x || new Error("save failed");
  }
  if (!er && n > 0) {
    let row = null;
    try {
      row = await E(uid);
    } catch {}
    return { t: "ok", row: row || { id: exId || savedId, ...a, verified_at: null } };
  }
  let cur,
    rb = !0;
  try {
    cur = await E(uid);
  } catch {
    rb = !1;
  }
  if (!rb) {
    if (er && isPg(er) && !/^23505$/.test(String(er.code))) throw er;
    throw er || new Error("could not confirm");
  }
  if (exId) {
    if (!cur) return { t: "gone" };
    if (cur.id !== exId) return { t: "other", row: cur };
    if (same(cur) && (!er || !isPg(er))) return { t: "ok", row: cur };
    throw er || new Error("save failed");
  }
  /* Add: a row is there. It is "ok" only when the insert's reply was lost (transport error) and the row holds exactly what we tried to add. */
  if (cur) return er && !isPg(er) && same(cur) ? { t: "ok", row: cur } : { t: "exists", row: cur };
  throw er || new Error("save failed");
}
'''+v[i1:]

# --- save: use owSaveCar instead of the owner-keyed upsert ---
old='''      const f = await U(o, {
        year: n,
        make: rr.current.make,
        model: rr.current.model,
        colour: r.colour,
        plate: r.plate,
        serviceType: "private",
        operationCard: "",
        vehicleClass: "",
        luxury: !1,
      });
      G("driver");
      let f2 = f;
      try {
        f2 = (await E(o)) || f;
      } catch {}
      (m(f2), p(k(f2)), h(!0), I(null), setOWED(!1));'''
new='''      const sv = await owSaveCar(
        o,
        {
          year: n,
          make: rr.current.make,
          model: rr.current.model,
          colour: r.colour,
          plate: r.plate,
          serviceType: "private",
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
      if (sv.t === "gone") {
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
      G("driver");
      const f2 = sv.row;
      if (!f2) throw new Error("no row");
      (m(f2), p(k(f2)), h(!0), I(null), setOWED(!1), setOWN(null));'''
v=sub(v,old,new,1,"save call")

# --- OWN note state + banner ---
v=sub(v,"    [RMK, setRMK] = l.useState(null),","    [RMK, setRMK] = l.useState(null),\n    [OWN, setOWN] = l.useState(null),",1,"own state")
v=sub(v,'''        c === void 0
          ? LE
            ? a.jsxs("div", {''','''        OWN && c !== void 0
          ? a.jsx("p", {
              role: "status",
              "data-ow": "ride-car-note",
              className: "card mt-4 !p-4 text-[13.5px] font-semibold leading-snug",
              children: OWN,
            })
          : null,
        c === void 0
          ? LE
            ? a.jsxs("div", {''',1,"own banner")

# --- removal: always reconcile ---
old=v[v.index("  async function P() {"):v.index("  /* read-only: never deletes, only looks.")]
new='''  async function P() {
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
'''
v=v.replace(old,new)
# --- PC: show note on other ---
v=sub(v,'''      if (!cur) owGone();
      else if (tid && cur.id !== tid) owOther(cur);
      else (owRMK("present"), setRME(owStillTxt()));''','''      if (!cur) owGone();
      else if (tid && cur.id !== tid) {
        owOther(cur);
        setOWN(
          t(
            e,
            "Your car was removed, and a different car is saved on your account now. This is its current summary.",
            "Su carro se quitó, y ahora hay un carro distinto guardado en su cuenta. Este es su resumen actual.",
          ),
        );
      } else (owRMK("present"), setRME(owStillTxt()));''',1,"pc other")

# --- send: pass the expected revision; stale is not sendable ---
v=sub(v,"    const pk2 = await OWAS(o, k, { sig: sg, key: key });\n    if (pk2.s !== \"committed\" && pk2.s !== \"existing\") {",
        "    const pk2 = await OWAS(o, k, { sig: sg, key: key, rev: OWRV(o, k) });\n    if (pk2.s !== \"committed\" && pk2.s !== \"existing\") {",1,"owas rev")
v=sub(v,'pk2.s === "nodraft"\n          ? T(','pk2.s === "nodraft" || pk2.s === "stale"\n          ? T(',1,"stale msg")
open(f"{OUT}/Vehicle-Car5.js","w").write(v)
print("ok")
