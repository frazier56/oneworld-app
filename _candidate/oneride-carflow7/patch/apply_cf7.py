#!/usr/bin/env python3
"""Rebuild CarFlow7 chunks from CarFlow6 chunks. usage: apply_cf7.py SRC_DIR(with *-Car6.js) OUT_DIR. Exact-once anchors."""
import sys,os
src,out=sys.argv[1],sys.argv[2]
def rd(n): return open(os.path.join(src,n),encoding="utf-8").read()
def wr(n,s): open(os.path.join(out,n),"w",encoding="utf-8").write(s)
def sub(s,a,b):
    assert s.count(a)==1,("anchor count",s.count(a),a[:80])
    return s.replace(a,b)
h=rd("Home-Car6.js"); h=sub(h,'"./OwCarKit-Car6.js"','"./OwCarKit-Car7.js"'); wr("Home-Car7.js",h)
wr("OwCarKit-Car7.js",rd("OwCarKit-Car6.js"))
v=rd("Vehicle-Car6.js"); v=sub(v,'"./OwCarKit-Car6.js"','"./OwCarKit-Car7.js"')

# ---- Severe 1: owSaveCar. One structured attempt; an ambiguous write + a failed authority read is never a generic failure.
v=sub(v,'''  const exId = ex && ex.id ? ex.id : "";
  let er = null,
    n = 0,
    savedId = "";''','''  const exId = ex && ex.id ? ex.id : "";
  /* the structured attempt (owner, kind, target id, normalized fields, receipt class): the caller keeps it so a read-only Check again
     can judge the owner's row against exactly what was tried. rc: pos | zero | lost | conflict | pg | none. */
  const att = { owner: uid, kind: exId ? "edit" : "add", id: exId || null, fields: a, rc: "none" };
  let er = null,
    n = 0,
    savedId = "";''')
v=sub(v,'''  if (!er && n > 0) {
    /* a positive receipt is NOT the canonical result''','''  att.rc = er ? (isPg(er) ? (String(er.code) === "23505" ? "conflict" : "pg") : "lost") : n > 0 ? "pos" : "zero";
  if (n > 0 && savedId) att.id = savedId;
  if (!er && n > 0) {
    /* a positive receipt is NOT the canonical result''')
v=sub(v,'if (!rd) return { t: "unconfirmed", id: rcId };','if (!rd) return { t: "unconfirmed", id: rcId, att: att };')
v=sub(v,'''  if (!rb) {
    if (er && isPg(er) && !/^23505$/.test(String(er.code))) throw er;
    throw er || new Error("could not confirm");
  }''','''  if (!rb) {
    /* only a definite, evaluated rejection may fail plainly. A lost or unevaluated reply, a zero-row result or a conflict with a failed
       authority read is UNKNOWN: the caller holds every write behind a read-only Check again. */
    if (er && isPg(er) && !/^23505$/.test(String(er.code))) throw er;
    return { t: "unconfirmed", id: exId || null, att: att };
  }''')
v=sub(v,'''    if (same(cur) && (!er || !isPg(er))) return { t: "ok", row: cur };
    throw er || new Error("save failed");
  }''','''    if (same(cur) && (!er || !isPg(er))) return { t: "ok", row: cur };
    if (er && isPg(er) && !/^23505$/.test(String(er.code))) throw er;
    /* the row still holds exactly what it held before our attempt: nothing happened, a plain retry is safe */
    if (ex && cur.year === ex.year && cur.make === ex.make && cur.model === ex.model && cur.colour === ex.colour && cur.plate === ex.plate)
      throw er || new Error("save failed");
    /* the same car holds a newer or different state: show it, never write over it */
    return { t: "newer", row: cur };
  }''')
# caller
v=sub(v,'    svHold = l.useRef(false),\n','    svHold = l.useRef(false),\n    owSvAt = l.useRef(null),\n')
v=sub(v,'''      if (sv.t === "unconfirmed") {
        /* the write may have gone through''','''      if (sv.t === "newer") {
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
        /* the write may have gone through''')
v=sub(v,'''        rmT.current = sv.id || (c && c.id) || null;
        svHold.current = true;''','''        rmT.current = sv.id || (c && c.id) || null;
        owSvAt.current = sv.att || null;
        svHold.current = true;''')
# read-only Check again: judge the canonical row against the structured attempt
v=sub(v,'''      if (!cur) (svHold.current = false, owGone());
      else if (tid && cur.id !== tid) {''','''      const at = sh ? owSvAt.current : null;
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
      } else if (tid && cur.id !== tid) {''')
# ---- Severe 2: photo section + vehicle-bound controls gated during the unresolved Save hold
v=sub(v,'function ee({ car: e, lang: o, onApproved: g }) {','function ee({ car: e, lang: o, onApproved: g, held: owHeld }) {')
v=sub(v,'    owRes = l.useRef(null),\n','    owRes = l.useRef(null),\n    owHR = l.useRef(!1),\n')
v=sub(v,'''  const owRdy =
      !x && !owRv && !owUnk && !owPd && owCf''','''  owHR.current = !!owHeld;
  const owRdy =
      !x && !owRv && !owUnk && !owHeld && !owPd && owCf''')
v=sub(v,'        owUnk,\n        owRv,\n        r.length,','        owUnk || !!owHeld,\n        owRv,\n        r.length,')
v=sub(v,'      unk: owUnk,\n      out: r.length,','      unk: owUnk || !!owHeld,\n      out: r.length,')
v=sub(v,'''    if (
      rs
        ? x || owRv
        : !owGd() ||
          x ||
          owRv ||
          owUnk ||''','''    if (
      rs
        ? x || owRv || owHR.current
        : !owGd() ||
          x ||
          owRv ||
          owUnk ||
          owHR.current ||''')
v=sub(v,'owOk = owCf && !owUnk && !owRv && !y && !owPd;','owOk = owCf && !owUnk && !owHeld && !owRv && !y && !owPd;')
v=sub(v,'''  function owBlk(e) {
    owGd() || (e.stopPropagation(), e.preventDefault());
  }''','''  function owBlk(e) {
    owGd() || (e.stopPropagation(), e.preventDefault());
  }
  /* a photo list change is applied only while the section is open for THIS car right now (an upload that finished during a hold is dropped) */
  const owGp = (f) => (nv) => {
    if (owEl.current === !0) f(nv);
  };''')
v=sub(v,'                    onChange: p,\n                    folder: "car",','                    onChange: owGp(p),\n                    folder: "car",')
v=sub(v,'                    onChange: owSetIn,\n                    folder: "car",','                    onChange: owGp(owSetIn),\n                    folder: "car",')
v=sub(v,'''          a.jsx(ee, {
            car: c,''','''          a.jsx(ee, {
            key: "ee" + c.id,
            held: owUnk,
            car: c,''')
v=sub(v,'c && a.jsx(OWX2, { lang: e, uid: o, vid: c.id }, "x2" + c.id),','c && a.jsx(OwHoldBox, { locked: owUnk, children: a.jsx(OWX2, { lang: e, uid: o, vid: c.id }) }, "x2" + c.id),')
v=sub(v,'c && a.jsx(OwApply, { e: e, c: c, uid: o }, "ow-apply"),','c && a.jsx(OwHoldBox, { locked: owUnk, children: a.jsx(OwApply, { e: e, c: c, uid: o }) }, "ow-apply"),')
v=sub(v,'function OwSummary({ e, c, MK, N, onEdit, locked }) {','''/* vehicle-bound controls while the Save is unresolved: inert, and any change/click/drop that arrives late (an already-open chooser) is stopped */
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
function OwSummary({ e, c, MK, N, onEdit, locked }) {''')
# ---- class sweep: OwReq (class-change request): an ambiguous write + failed read-back blocks a second write until a read succeeds
v=sub(v,'    [unc, setUnc] = l.useState(!1),\n','    [unc, setUnc] = l.useState(!1),\n    [amb, setAmb] = l.useState(!1),\n')
v=sub(v,'          setLe(!1);\n          setUnc(!1);\n','          setLe(!1);\n          setUnc(!1);\n          setAmb(!1);\n')
v=sub(v,'  async function send() {\n    if (bzr.current) return;','  async function send() {\n    if (bzr.current || amb) return;')
v=sub(v,'''    } catch {
      setEr(
        t(
          e,
          "That did not send. Check below, then try again.",''','''    } catch (x0) {
      if (!/^([0-9A-Z]{5}|PGRST\\d{3})$/.test(String((x0 && x0.code) ?? ""))) setAmb(!0);
      setEr(
        t(
          e,
          "That did not send. Check below, then try again.",''')
v=sub(v,'  async function cancel() {\n    if (bzr.current) return;','  async function cancel() {\n    if (bzr.current || amb) return;')
v=sub(v,'''    } catch {
      setEr(
        t(
          e,
          "That did not cancel. Check below, then try again.",''','''    } catch (x0) {
      if (!/^([0-9A-Z]{5}|PGRST\\d{3})$/.test(String((x0 && x0.code) ?? ""))) setAmb(!0);
      setEr(
        t(
          e,
          "That did not cancel. Check below, then try again.",''')
# ---- summary Cancel: also clears the saved acknowledgement (Change already does), so Save -> Cancel -> Change never shows a stale "Saved"
v=sub(v,'''                          (p(k(c)), setOWED(!1), d(null));''','''                          (p(k(c)), setOWED(!1), d(null), h(!1));''')
wr("Vehicle-Car7.js",v)
print("ok")
