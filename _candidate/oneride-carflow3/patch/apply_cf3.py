import sys,re
SRC=sys.argv[1]; OUT=sys.argv[2]
def rd(n): return open(f"{SRC}/{n}").read()
def sub(s,old,new,cnt=1,label=""):
    c=s.count(old)
    if c!=cnt: raise SystemExit(f"ANCHOR {label or old[:60]!r}: expected {cnt} got {c}")
    return s.replace(old,new)

# ================= OwCarKit =================
k=rd("OwCarKit-Car2.js")

# load: expose att map
k=sub(k,"""      const map = {},
        rev = {};
      for (const k of Object.keys(recs)) {
        const d = owDec(recs[k]);
        if (d) {
          map[k] = d;
          rev[k] = recs[k].rev || "";
        }
      }
      return { map, rev, ok: true };""","""      const map = {},
        rev = {},
        att = {};
      for (const k of Object.keys(recs)) {
        const d = owDec(recs[k]);
        if (d) {
          map[k] = d;
          rev[k] = recs[k].rev || "";
          if (recs[k].att && recs[k].att.key) att[k] = recs[k].att;
        }
      }
      return { map, rev, att, ok: true };""",label="load")

# put / del
i0=k.index("/* One platform's draft, one record. Returns the new revision. */")
i1=k.index("/* Tiny registry so ONE send button")
k=k[:i0]+'''/* One platform's draft, one record. Returns {s:"committed"|"failed", rev}. Nothing is published unless it committed.
   sg is the file signature of this draft: an unresolved send attempt (att) survives only while it still matches. */
export async function owDraftPut(uid, k, m, sg) {
  if (!uid || !k) return { s: "failed", rev: "" };
  const rev = owRevNew();
  try {
    const db = await idb();
    try {
      const tx = db.transaction(PS, "readwrite");
      const os = tx.objectStore(PS);
      const cur = await rq(os.get(pkey(uid, k)));
      const rec = { ...owEnc(m), rev };
      if (cur && cur.att && cur.att.key && sg && cur.att.sig === sg) rec.att = cur.att;
      os.put(rec, pkey(uid, k));
      await txd(tx);
    } finally {
      db.close();
    }
  } catch {
    return { s: "failed", rev: "" };
  }
  (memo[uid] || (memo[uid] = {}))[k] = m;
  (memoRev[uid] || (memoRev[uid] = {}))[k] = rev;
  owPing(uid, k, rev);
  return { s: "committed", rev };
}
/* Removes one platform's draft only if it is still the revision this tab knows.
   Returns "committed", "stale" (another tab changed it, nothing removed) or "failed". */
export async function owDraftDel(uid, k, ifRev) {
  if (!uid || !k) return "failed";
  let s = "committed";
  try {
    const db = await idb();
    try {
      const tx = db.transaction(PS, "readwrite");
      const os = tx.objectStore(PS);
      const cur = await rq(os.get(pkey(uid, k)));
      if (cur && ifRev && cur.rev && cur.rev !== ifRev) s = "stale";
      else os.delete(pkey(uid, k));
      await txd(tx);
    } finally {
      db.close();
    }
  } catch {
    s = "failed";
  }
  if (s === "committed") {
    if (memo[uid]) delete memo[uid][k];
    if (memoRev[uid]) delete memoRev[uid][k];
    owPing(uid, k, "");
  }
  return s;
}
/* Unresolved send attempt for one platform, kept inside that platform's draft record so it survives a reload and is shared by every tab. */
export async function owAttGet(uid, k) {
  try {
    const db = await idb();
    try {
      const v = await rq(db.transaction(PS).objectStore(PS).get(pkey(uid, k)));
      return { ok: true, att: v && v.att && v.att.key ? v.att : null };
    } finally {
      db.close();
    }
  } catch {
    return { ok: false, att: null };
  }
}
export async function owAttSet(uid, k, att) {
  if (!uid || !k || !att || !att.key) return "";
  try {
    const db = await idb();
    try {
      const tx = db.transaction(PS, "readwrite");
      const os = tx.objectStore(PS);
      const cur = await rq(os.get(pkey(uid, k)));
      if (!cur) {
        await txd(tx);
        return "";
      }
      if (cur.att && cur.att.key && cur.att.sig === att.sig) {
        await txd(tx);
        return cur.att.key;
      }
      os.put({ ...cur, att: { key: att.key, sig: att.sig } }, pkey(uid, k));
      await txd(tx);
      return att.key;
    } finally {
      db.close();
    }
  } catch {
    return "";
  }
}
export async function owAttClear(uid, k, key) {
  if (!uid || !k) return false;
  try {
    const db = await idb();
    try {
      const tx = db.transaction(PS, "readwrite");
      const os = tx.objectStore(PS);
      const cur = await rq(os.get(pkey(uid, k)));
      if (cur && cur.att && (!key || cur.att.key === key)) {
        const n = { ...cur };
        delete n.att;
        os.put(n, pkey(uid, k));
      }
      await txd(tx);
      return true;
    } finally {
      db.close();
    }
  } catch {
    return false;
  }
}

'''+k[i1:]

# calendar focus
k=sub(k,"""  /* a bound moved (midnight): keep the focused day inside it */
  R.useEffect(() => {
    if (!inB(fd)) setFd(clampB(fd));
  }, [mn, mx]);""","""  /* what kind of control had focus last: a disabled day drops browser focus to BODY, so remember it */
  const fk = R.useRef("day");
  R.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const on = (ev) => {
      const t0 = ev.target;
      fk.current = t0 && t0.hasAttribute && t0.hasAttribute("data-day") ? "day" : "other";
    };
    el.addEventListener("focusin", on);
    return () => el.removeEventListener("focusin", on);
  }, []);
  /* a bound moved (midnight): keep the focused day inside it, and keep keyboard focus on the replacement day */
  R.useEffect(() => {
    if (!inB(fd)) {
      const nd = clampB(fd);
      const ae = document.activeElement,
        el = ref.current;
      const lost = !ae || ae === document.body || (el && el.contains(ae) && ae.hasAttribute && ae.hasAttribute("data-day"));
      if (fk.current === "day" && lost) fq.current = nd;
      setFd(nd);
    }
  }, [mn, mx]);""",label="cal")
# fq must be declared before use: move declaration of fq up (it is declared later with const) -> use ref created earlier
k=sub(k,"""  const fq = R.useRef(null);
  const moveTo = (iso) => {""","""  const moveTo = (iso) => {""",label="fqdecl")
k=sub(k,"""  const fk = R.useRef("day");""","""  const fk = R.useRef("day"),
    fq = R.useRef(null);""",label="fqdecl2")
open(f"{OUT}/OwCarKit-Car3.js","w").write(k)
print("kit ok")

# ================= Vehicle =================
v=rd("Vehicle-Car2.js")
v=sub(v,'} from "./OwCarKit-Car2.js";','} from "./OwCarKit-Car3.js";',label="vimport")
v=sub(v,"""  owDraftDel as OWDD,
""","""  owDraftDel as OWDD,
  owAttGet as OWAG,
  owAttSet as OWAS,
  owAttClear as OWAC,
""",label="vimp2")

# ---- state: persist failures
v=sub(v,"""    [hyd, setHyd] = l.useState("loading"),""","""    [pf, setPf] = l.useState({}),
    [pk, setPk] = l.useState(0),
    [hyd, setHyd] = l.useState("loading"),""",label="pfstate")
v=sub(v,"""    keyR = l.useRef({}),
    outR = l.useRef({}),""","""    keyR = l.useRef({}),
    attR = l.useRef({}),
    dlR = l.useRef({}),
    outR = l.useRef({}),""",label="refs")
# reset on owner change
v=sub(v,"""    keyR.current = {};
    outR.current = {};
    setHyd("loading");""","""    keyR.current = {};
    attR.current = {};
    dlR.current = {};
    setPf({});
    outR.current = {};
    setHyd("loading");""",label="reset")

# ---- persistence effect
i0=v.index("  /* Per-platform changed-record writes. Never rewrites the whole owner. */")
i1=v.index("  /* Another tab changed one platform: read only that record. */")
v=v[:i0]+'''  /* Per-platform changed-record writes. Never rewrites the whole owner. Only a committed write counts as saved. */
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
'''+v[i1:]

# cross-tab: use pull
v=sub(v,"""      if (m.rev && revR.current[k] === m.rev) return;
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
    });""","""      if (m.rev && revR.current[k] === m.rev) return;
      await pull(uid, k);
    });""",label="xtab")

# ---- idempotency + outcome typing
v=sub(v,"""    okR.current[k] = true;
    delete keyR.current[k];
    setSub((s) => {""","""    okR.current[k] = true;
    delete keyR.current[k];
    OWAC(o, k);
    setSub((s) => {""",label="done-attclear")
v=sub(v,"""      done(k, op);
      return { t: ty };
    }
    let st = 0,""","""      OWAC(o, k, key);
      done(k, op);
      return { t: ty };
    }
    let st = 0,""",label="fc-success")
v=sub(v,"""      if (row) {
        done(k, op);
        return { t: owOutOf(row.status) || "pending" };
      }
      setErr(""","""      if (row) {
        const ty2 = owOutOf(row.status);
        if (!ty2) {
          setErr(
            k,
            T(
              "We couldn't confirm what happened. Your pictures are saved. Press Send again. Nothing is sent twice.",
              "No pudimos confirmar qué pasó. Sus fotos están guardadas. Oprima Enviar de nuevo. Nada se envía dos veces.",
            ),
          );
          return { t: "unknown" };
        }
        OWAC(o, k, key);
        done(k, op);
        return { t: ty2 };
      }
      setErr(""",label="fc-row")
v=sub(v,"""    const sg = owDhFs(f.a) + "#" + owDhFs(f.r),
      kk = keyR.current[k],
      key = kk && kk.sig === sg ? kk.key : keyFor(k, f.a, f.r);
    keyR.current[k] = { sig: sg, key: key };
""","""    const sg = owDhFs(f.a) + "#" + owDhFs(f.r),
      kk = keyR.current[k];
    let key = kk && kk.sig === sg ? kk.key : "";
    if (!key) {
      /* the unresolved attempt lives in this platform's draft record: it survives reload and is the same in every tab */
      const sa = await OWAG(o, k);
      key = sa.ok && sa.att && sa.att.sig === sg ? sa.att.key : keyFor(k, f.a, f.r);
    }
    const pk2 = await OWAS(o, k, { sig: sg, key: key });
    if (pk2) key = pk2;
    keyR.current[k] = { sig: sg, key: key };
""",label="send-key")

# ---- OwApply: plan guard + grouped outcome
lines=v.split("\n")
a0=next(i for i,x in enumerate(lines) if x=="  const same = (pl, k, sg) => {")
a1=next(i for i,x in enumerate(lines) if x=="  if (carDone && nA === 0 && !st) return null;")
NEWRUN='''  const same = (pl, k, sg) => {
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
              " went through. It may have. Your screenshots are saved. Press Send again. Nothing is sent twice.",
            "No pudimos confirmar que " +
              unk.join(", ") +
              " se envió. Puede que sí. Sus capturas están guardadas. Oprima Enviar de nuevo. Nada se envía dos veces.",
          ),
        );
      if (bad.length)
        p.push(
          L(
            (good.length || rej.length || unk.length ? "" : "Nothing was sent. ") +
              "Not finished: " +
              bad.join(", ") +
              ". Check the message on the app card and press Send again.",
            (good.length || rej.length || unk.length ? "" : "No se envió nada. ") +
              "No terminó: " +
              bad.join(", ") +
              ". Revise el mensaje en la tarjeta de la app y oprima Enviar de nuevo.",
          ),
        );
      if (carTxt) p.push(carTxt);
      return p.join("\\n");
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
              " was sent. Check it and press Send again." +
              (handled ? " Already handled: " + grp("") : ""),
            "Su solicitud cambió antes de enviar " +
              chg.join(", ") +
              ". Revísela y oprima Enviar de nuevo." +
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
                  "Car photos: not sent yet. Press Send again.",
                  "Fotos del carro: aún no se enviaron. Oprima Enviar de nuevo.",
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
              "Your car photos changed. Check them and press Send again." +
                (handled ? " Already handled: " + grp("") : ""),
              "Las fotos de su carro cambiaron. Revíselas y oprima Enviar de nuevo." +
                (handled ? " Ya procesado: " + grp("") : ""),
            ),
          });
          return;
        }
        try {
          rs = await OWREG.car.send();
        } catch {}
        if (!rs || !rs.ok) {
          setSt({
            err: !0,
            msg: handled
              ? grp(
                  L(
                    "Car photos: did not go through. Press Send again to finish. Nothing is sent twice.",
                    "Fotos del carro: no se enviaron. Oprima Enviar de nuevo para terminar. Nada se envía dos veces.",
                  ),
                )
              : L(
                  "The car photos did not go through. Nothing was sent. Press Send again.",
                  "Las fotos del carro no se enviaron. No se envió nada. Oprima Enviar de nuevo.",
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
          "We couldn't confirm it was sent. Press Send again. Nothing is sent twice.",
          "No pudimos confirmar el envío. Oprima Enviar de nuevo. Nada se envía dos veces.",
        ),
      });
    } finally {
      inf.current = !1;
    }
  }'''
lines[a0:a1]=NEWRUN.split("\n")
v="\n".join(lines)

# status shows one outcome group per line
v=sub(v,"""            "data-ow": "ride-apply-status",
            className:
              "mt-3 text-[13.5px] font-bold leading-snug " +""","""            "data-ow": "ride-apply-status",
            style: { whiteSpace: "pre-line" },
            className:
              "mt-3 text-[13.5px] font-bold leading-snug " +""",label="prelinestatus")
# ---- car registry identity
v=sub(v,"""      sig: [owRdy, x, owRvw, !!owPd, owUnk, owRv, r.length, owIn.length].join("|"),
      ready: owRdy,""","""      /* the ordered photo identities and the vehicle/owner are part of what was authorized, not just the counts */
      sig: [
        owRdy,
        x,
        owRvw,
        !!owPd,
        owUnk,
        owRv,
        r.length,
        owIn.length,
        e.id,
        e.owner_id || "",
        r.map(String).join(","),
        owIn.map(String).join(","),
      ].join("|"),
      vid: e.id,
      ready: owRdy,""",label="carsig")
# apps registry: live revision lookup
v=sub(v,"""      sigs: sigs,
      busy: !!opK || busy,""","""      sigs: sigs,
      rev: (k) => revR.current[k] || "",
      busy: !!opK || busy,""",label="appsrev")

# ---- removal uncertainty
v=sub(v,"""    [RME, setRME] = l.useState(null),""","""    [RME, setRME] = l.useState(null),
    [RMK, setRMK] = l.useState(null),""",label="rmk")
i0=v.index("  async function P() {")
i1=v.index("  const b = (s, n, f = {}) =>")
v=v[:i0]+'''  const owStillTxt = () =>
    t(
      e,
      "We could not remove your car. Your car is still saved. Try again.",
      "No pudimos quitar su carro. Su carro sigue guardado. Intente de nuevo.",
    );
  const owUnkTxt = () =>
    t(
      e,
      "We could not confirm whether your car was removed. Check again before you try anything else.",
      "No pudimos confirmar si su carro se quitó. Revise de nuevo antes de intentar otra cosa.",
    );
  const owGone = () => (m(null), p(C), y(!1), h(!1), setRME(null), setRMK(null));
  async function P() {
    if (!o || rmR.current) return;
    rmR.current = !0;
    (v(!0), setRME(null), setRMK(null));
    try {
      let okD = !0;
      try {
        await z(o);
      } catch {
        okD = !1;
      }
      if (okD) owGone();
      else {
        /* the delete may have committed while the reply was lost: ask the server before saying anything */
        let st = "unknown";
        try {
          st = (await E(o)) ? "present" : "missing";
        } catch {}
        if (st === "missing") owGone();
        else if (st === "present") (setRMK("present"), setRME(owStillTxt()));
        else (setRMK("unknown"), setRME(owUnkTxt()));
      }
    } finally {
      rmR.current = !1;
      v(!1);
    }
  }
  /* read-only: never deletes, only looks */
  async function PC() {
    if (!o || rmR.current) return;
    rmR.current = !0;
    v(!0);
    try {
      let cur;
      try {
        cur = await E(o);
      } catch {
        setRMK("unknown");
        setRME(owUnkTxt());
        return;
      }
      if (cur) (setRMK("present"), setRME(owStillTxt()));
      else owGone();
    } finally {
      rmR.current = !1;
      v(!1);
    }
  }
'''+v[i1:]
v=sub(v,"""                    onClick: P,
                    className:
                      "ow-tap rounded-xl bg-rose-600 py-3 text-[14px] font-bold text-white disabled:opacity-50",
                    children: RME
                      ? t(e, "Try again", "Intentar de nuevo")
                      : t(e, "Remove", "Quitar"),""","""                    onClick: RMK === "unknown" ? PC : P,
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
                          : t(e, "Remove", "Quitar"),""",label="rmbtn")

# ---- visible save failures per platform
v=sub(v,"""              v &&
                a.jsx("p", {
                  className: "text-[13px] leading-snug",
                  "data-ow": "platform-" + k + "-facts",""","""              pf[k] &&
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
                  "data-ow": "platform-" + k + "-facts",""",label="pfrender")
open(f"{OUT}/Vehicle-Car3.js","w").write(v)

# ================= Home =================
h=rd("Home-Car2.js")
h=sub(h,'from "./OwCarKit-Car2.js";','from "./OwCarKit-Car3.js";',label="himp")
# one owner- and sequence-scoped vehicle result decides existence, Presence and the default role
h=sub(h,"""    n = OWV || (t ? "driver" : "rider"),""","""    owCar = OWCX.u === i && (OWCX.s === "found" || OWCX.s === "empty") ? OWCX.v : t,
    n = OWV || (owCar ? "driver" : "rider"),""",label="hn")
h=sub(h,"""      (OWV || t !== void 0) && n !== n0 && m(n);
    }, [i, n, n0, OWV, t]),""","""      (OWV || owCar !== void 0) && n !== n0 && m(n);
    }, [i, n, n0, OWV, owCar]),""",label="hsync")
h=sub(h,"""                  n === "driver" &&
                    i &&
                    t &&
                    e.jsx(OwPresence""","""                  n === "driver" &&
                    i &&
                    owCar &&
                    e.jsx(OwPresence""",label="hpres")
open(f"{OUT}/Home-Car3.js","w").write(h)
print("veh+home written")
