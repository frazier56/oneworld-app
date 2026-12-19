#!/usr/bin/env python3
"""Rebuild CarFlow6 chunks from CarFlow5 chunks. usage: apply_cf6.py SRC_DIR(with *-Car5.js) OUT_DIR. Exact-once anchors."""
import sys,os
src,out=sys.argv[1],sys.argv[2]
def rd(n): return open(os.path.join(src,n),encoding="utf-8").read()
def wr(n,s): open(os.path.join(out,n),"w",encoding="utf-8").write(s)
def sub(s,a,b):
    assert s.count(a)==1,("anchor count",s.count(a),a[:70])
    return s.replace(a,b)
# Home / OwCarKit: only the import name changes
h=rd("Home-Car5.js"); h=sub(h,'"./OwCarKit-Car5.js"','"./OwCarKit-Car6.js"'); wr("Home-Car6.js",h)
wr("OwCarKit-Car6.js",rd("OwCarKit-Car5.js"))
v=rd("Vehicle-Car5.js"); v=sub(v,'"./OwCarKit-Car5.js"','"./OwCarKit-Car6.js"')

# ---- Issue 1: one captured snapshot (files + signature + read revision) per operation
v=sub(v,'''    const sg = owDhFs(f.a) + "#" + owDhFs(f.r),
      kk = keyR.current[k];''','''    const sg = op && op.sg ? op.sg : owDhFs(f.a) + "#" + owDhFs(f.r),
      kk = keyR.current[k];''')
v=sub(v,'''    const pk2 = await OWAS(o, k, { sig: sg, key: key, rev: OWRV(o, k) });''','''    /* the revision is the one captured with the displayed files when the press began (not the stale memo) */
    const pk2 = await OWAS(o, k, { sig: sg, key: key, rev: op && typeof op.rv === "string" ? op.rv : OWRV(o, k) });''')
v=sub(v,'''      sinf.current[k] = false;
      outR.current[k] = { t: "notsent" };
      return outR.current[k];
    }
    key = pk2.key;''','''      sinf.current[k] = false;
      outR.current[k] = { t: "notsent" };
      /* refresh the visible snapshot from the stored draft so the retry uses what is really saved */
      if (pk2.s === "stale") {
        try {
          await pull(o, k);
        } catch {}
      }
      return outR.current[k];
    }
    key = pk2.key;''')
v=sub(v,'''    const op = { id: ++opSeq.current, k: k, uid: o, ds: ds, a: f0.a, r: f0.r };''','''    const op = { id: ++opSeq.current, k: k, uid: o, ds: ds, a: f0.a, r: f0.r, rv: revR.current[k] || "", sg: owDhFs(f0.a) + "#" + owDhFs(f0.r) };''')
v=sub(v,'''      ds: dsR.current,
      a: f0.a,
      r: f0.r,
    };''','''      ds: dsR.current,
      a: f0.a,
      r: f0.r,
      rv: revR.current[k] || "",
      sg: owDhFs(f0.a) + "#" + owDhFs(f0.r),
    };''')

# ---- Issue 2: the save receipt is kept apart from the canonical owner read
a=v.index("  if (!er && n > 0) {\n    let row = null;")
b=v.index("  let cur,\n    rb = !0;",a)
v=v[:a]+'''  if (!er && n > 0) {
    /* a positive receipt is NOT the canonical result: read the owner's row and judge it on its own */
    const rcId = exId || savedId;
    let row,
      rd = !0;
    try {
      row = await E(uid);
    } catch {
      rd = !1;
    }
    if (!rd) return { t: "unconfirmed", id: rcId };
    if (!row) return { t: "absent", id: rcId };
    if (row.id === rcId) return { t: "ok", row: row };
    return { t: "other", row: row };
  }
'''+v[b:]
v=sub(v,'''    if (!cur) return { t: "gone" };
    if (cur.id !== exId) return { t: "other", row: cur };''','''    if (!cur) return { t: "absent", id: exId };
    if (cur.id !== exId) return { t: "other", row: cur };''')
# caller
v=sub(v,'''      if (sv.t === "gone") {
        owGone();''','''      if (sv.t === "unconfirmed") {
        /* the write may have gone through but the owner's row could not be read: hold every write behind a read-only "Check again" */
        rmT.current = sv.id || (c && c.id) || null;
        svHold.current = true;
        owRMK("unknown");
        setRME(owSvUnkTxt());
        return;
      }
      if (sv.t === "gone" || sv.t === "absent") {
        owGone();''')
v=sub(v,'''      G("driver");
      const f2 = sv.row;''','''      svHold.current = false;
      G("driver");
      const f2 = sv.row;''')
v=sub(v,'''  const owUnkTxt = () =>''','''  const owSvUnkTxt = () =>
    t(
      e,
      "We could not confirm whether your car was saved. Check again before you try anything else.",
      "No pudimos confirmar si su carro se guardó. Revise de nuevo antes de intentar otra cosa.",
    );
  const owUnkTxt = () =>''')
v=sub(v,'''    rmT = l.useRef(null),''','''    rmT = l.useRef(null),
    svHold = l.useRef(false),''')
# Check again: unknown text depends on which write is unresolved; saved result shows Saved
v=sub(v,'''      let cur;
      try {
        cur = await E(o);
      } catch {
        owRMK("unknown");
        setRME(owUnkTxt());
        return;
      }
      if (!cur) owGone();
      else if (tid && cur.id !== tid) {
        owOther(cur);
        setOWN(
          t(
            e,
            "Your car was removed, and a different car is saved on your account now. This is its current summary.",
            "Su carro se quitó, y ahora hay un carro distinto guardado en su cuenta. Este es su resumen actual.",
          ),
        );
      } else (owRMK("present"), setRME(owStillTxt()));''','''      let cur;
      const sh = svHold.current;
      try {
        cur = await E(o);
      } catch {
        owRMK("unknown");
        setRME(sh ? owSvUnkTxt() : owUnkTxt());
        return;
      }
      if (!cur) (svHold.current = false, owGone());
      else if (tid && cur.id !== tid) {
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
      } else (owRMK("present"), setRME(owStillTxt()));''')
v=sub(v,'owUnk && !w && c\n','owUnk && !w && (c || svHold.current)\n')
v=sub(v,'''                  disabled: i,
                  className: "min-w-0 space-y-4 disabled:opacity-60",''','''                  disabled: i || owUnk,
                  className: "min-w-0 space-y-4 disabled:opacity-60",''')
wr("Vehicle-Car6.js",v)
print("ok")
