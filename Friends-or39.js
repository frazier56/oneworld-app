/* or39 (Lee's B5, Orchestrator 27 Dec 2:05 a.m.): Share with friends. Passengers invite passengers.
   The member's own link and QR, three plain steps, and his friends with "x of 20 rides". The numbers come from ride_friend_me() only.
   The credit cannot be spent yet, and the page says so. Separate from the driver bonus (Invite drivers). */
import { b as useLang, u as useAuth, f as useLoc, a as R, j as t, eE as SignIn, W as tr, y as path, s as SB } from "./index-DpAwH6VP.js";
import { B as BackLink } from "./BackLink-CLcv0jle.js";
const withTimeout = (p, ms) => { let z; return Promise.race([Promise.resolve(p), new Promise((_, no) => { z = setTimeout(() => no(new Error("slow")), ms); })]).finally(() => clearTimeout(z)); };
let lib = null;
const qrLib = () => (window.qrcode ? Promise.resolve() : lib || (lib = new Promise((ok, no) => { const s = document.createElement("script"); s.src = "/onerideqr/qr.js"; s.onload = ok; s.onerror = () => { lib = null; no(new Error("qr")); }; document.head.append(s); })));
function draw(url) {
  const q = window.qrcode(0, "M"); q.addData(url); q.make();
  const n = q.getModuleCount(), k = 12, o = 4 * k, c = document.createElement("canvas"); c.width = c.height = n * k + 2 * o;
  const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.fillStyle = "#0B0F1A";
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) q.isDark(y, x) && g.fillRect(o + x * k, o + y * k, k, k);
  return c.toDataURL("image/png");
}
export default function Friends() {
  const { lang: l } = useLang(), { userId: uid, loading } = useAuth(), loc = useLoc(), T = (a, b) => tr(l, a, b);
  const [d, setD] = R.useState(void 0), [qr, setQr] = R.useState(null), [note, setNote] = R.useState(null), seq = R.useRef(0), busy = R.useRef(!1);
  const load = R.useCallback(() => {
    const q = ++seq.current; setD(void 0);
    withTimeout(SB.rpc("ride_friend_me"), 12e3).then((r) => { if (q !== seq.current) return; setD(r && !r.error && r.data && typeof r.data.code === "string" && Array.isArray(r.data.friends) ? r.data : null); }, () => q === seq.current && setD(null));
  }, []);
  R.useEffect(() => { setD(void 0); setQr(null); uid && load(); return () => { seq.current++; }; }, [uid]);
  const link = d ? window.location.origin + path("oneride", "") + "?friend=" + encodeURIComponent(d.code) : "";
  R.useEffect(() => { if (!link) return; let on = !0; qrLib().then(() => { on && setQr(draw(link)); }, () => {}); return () => { on = !1; }; }, [link]);
  R.useEffect(() => { if (!note) return; const z = setTimeout(() => setNote(null), 2500); return () => clearTimeout(z); }, [note]);
  if (!loading && !uid) return t.jsx(SignIn, { next: loc.pathname + loc.search });
  const text = T("Ride with OneRide. Pick your driver and your car.", "Viaje con OneRide. Elija su conductor y su carro.");
  const copy = async () => { try { await navigator.clipboard.writeText(link); setNote(T("Link copied", "Enlace copiado")); } catch { setNote(T("Copy the link below", "Copie el enlace de abajo")); } };
  const share = async () => {
    if (busy.current || !link) return; busy.current = !0;
    try { if (navigator.share) { try { await navigator.share({ text, url: link }); return; } catch (x) { if (x && x.name === "AbortError") return; } } await copy(); }
    finally { busy.current = !1; }
  };
  const canPick = (() => { try { return "contacts" in navigator && "ContactsManager" in window && !(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()); } catch { return !1; } })();
  const pick = async () => {
    if (busy.current || !link) return; busy.current = !0;
    try {
      const c = await navigator.contacts.select(["tel"], { multiple: !0 });
      const n = [...new Set((c || []).map((x) => String((x.tel && x.tel[0]) || "").replace(/[^0-9+]/g, "")).filter((x) => x.length >= 7))].slice(0, 10);
      if (n.length) window.location.href = "sms:" + n.join(",") + "?body=" + encodeURIComponent(text + " " + link);   /* her own messages app opens; she presses send herself */
    } catch {} finally { busy.current = !1; }
  };
  const earned = d ? Number(d.earned || 0) : 0, need = d ? Number(d.need || 20) : 20;
  const steps = [T("Share your link or your QR code.", "Comparta su enlace o su código QR."), T("Your friend joins OneRide and rides.", "Su amigo entra a OneRide y viaja."), T("After your friend's 20 paid rides, you earn 20 dollars in ride credit.", "Cuando su amigo complete 20 viajes pagados, usted gana 20 dólares en crédito de viaje.")];
  return t.jsxs("div", { "data-ow": "friends", "data-state": d === void 0 ? "loading" : d === null ? "error" : "ready", className: "mx-auto max-w-lg pb-24", children: [
    t.jsx("div", { className: "flex", children: t.jsx(BackLink, { to: path("oneride", "/rider"), label: T("Back", "Atrás") }) }),
    t.jsx("h1", { className: "mt-1 text-[24px] font-extrabold leading-tight", children: T("Share with friends", "Compartir con amigos") }),
    t.jsx("p", { "data-ow": "fr-slogan", className: "mt-1 text-[16px] font-bold leading-snug", style: { color: "#0e8177" }, children: T("20 rides, 20 dollars.", "20 viajes, 20 dólares.") }),
    earned > 0 ? t.jsxs("section", { "data-ow": "fr-earned", className: "card mt-3 !p-5", style: { borderColor: "rgba(13,148,136,.55)", borderWidth: 2 }, children: [
      t.jsx("p", { className: "text-[18px] font-extrabold leading-tight", children: T("You earned {n} dollars in ride credit.", "Usted ganó {n} dólares en crédito de viaje.").replace("{n}", String(earned)) }),
      t.jsx("p", { className: "mt-1 text-[14.5px] leading-snug opacity-80", children: T("You can use it soon.", "Podrá usarlo pronto.") })] }) : null,
    t.jsx("ol", { "data-ow": "fr-steps", className: "card mt-3 !p-5", style: { display: "grid", gap: 12, listStyle: "none", margin: "12px 0 0" }, children: steps.map((x, i) => t.jsxs("li", { style: { display: "flex", gap: 12, alignItems: "flex-start" }, children: [
      t.jsx("span", { "aria-hidden": !0, style: { flex: "none", width: 28, height: 28, borderRadius: "50%", display: "grid", placeItems: "center", background: "#0e8177", color: "#fff", fontSize: 14, fontWeight: 800 }, children: i + 1 }),
      t.jsx("span", { style: { fontSize: 15, lineHeight: 1.4, minWidth: 0, overflowWrap: "anywhere" }, children: x })] }, i)) }),
    t.jsx("p", { "data-ow": "fr-soon", className: "mt-2 px-1 text-[13px] leading-snug opacity-75", children: T("Ride credit cannot be used yet. We will tell you when it can.", "El crédito de viaje aún no se puede usar. Le avisaremos cuando se pueda.") }),
    d === void 0 ? t.jsx("div", { "data-ow": "fr-loading", className: "card ow-shimmer mt-3", style: { height: 180 } }) : null,
    d === null ? t.jsxs("div", { role: "alert", "data-ow": "fr-error", className: "card mt-3", children: [
      t.jsx("p", { style: { fontSize: 14.5, fontWeight: 700, lineHeight: 1.35 }, children: T("Your link did not load.", "Su enlace no cargó.") }),
      t.jsx("button", { type: "button", "data-ow": "fr-retry", onClick: load, className: "ow-tap ow-edge rounded-2xl border font-bold", style: { marginTop: 10, minHeight: 44, padding: "0 18px", fontSize: 14.5 }, children: T("Try again", "Intentar de nuevo") })] }) : null,
    d ? t.jsxs(R.Fragment, { children: [
      t.jsxs("section", { "data-ow": "fr-share", className: "card mt-3 !p-5", style: { textAlign: "center" }, children: [
        qr ? t.jsx("img", { "data-ow": "fr-qr", src: qr, alt: T("Your QR code", "Su código QR"), width: 200, height: 200, style: { display: "block", width: "min(200px, 62%)", height: "auto", margin: "0 auto 14px", borderRadius: 14 } }) : null,
        t.jsx("button", { type: "button", "data-ow": "fr-share-btn", onClick: share, className: "btn-primary ow-tap", style: { width: "100%", minHeight: 52, fontSize: 16, fontWeight: 800 }, children: T("Share", "Compartir") }),
        canPick ? t.jsx("button", { type: "button", "data-ow": "fr-contacts", onClick: pick, className: "ow-tap ow-edge rounded-2xl border font-bold", style: { width: "100%", minHeight: 48, marginTop: 10, fontSize: 15 }, children: T("Choose contacts", "Elegir contactos") }) : null,
        t.jsx("button", { type: "button", "data-ow": "fr-copy", onClick: copy, className: "ow-tap", style: { display: "block", width: "100%", minHeight: 44, marginTop: 10, padding: "6px 4px", fontSize: 13.5, lineHeight: 1.35, textDecoration: "underline", textUnderlineOffset: 3, overflowWrap: "anywhere", background: "none", border: 0, color: "inherit" }, "aria-label": T("Copy your link", "Copiar su enlace"), children: link.replace(/^https?:\/\//, "") }),
        t.jsx("p", { "data-ow": "fr-note", role: "status", "aria-live": "polite", style: { minHeight: 20, marginTop: 2, fontSize: 13.5, fontWeight: 700 }, children: note || "" })] }),
      t.jsx("h2", { className: "mt-5 px-1 text-[17px] font-extrabold", children: T("Your friends", "Sus amigos") }),
      d.friends.length ? t.jsx("section", { "data-ow": "fr-list", className: "card mt-2 !p-0 overflow-hidden", children: d.friends.map((f, i) => { const n = Math.max(0, Math.min(need, Number(f.rides || 0))); return t.jsxs("div", { "data-ow": "fr-row", "data-done": f.done ? "1" : "0", style: { padding: "12px 16px", borderTop: i ? "1px solid rgba(128,128,128,.22)" : "none" }, children: [
        t.jsxs("div", { style: { display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }, children: [
          t.jsx("span", { style: { fontSize: 15, fontWeight: 700, minWidth: 0, overflowWrap: "anywhere" }, children: f.name && f.name !== "—" ? f.name : T("A friend", "Un amigo") }),
          t.jsx("span", { style: { fontSize: 13.5, fontWeight: 700, whiteSpace: "nowrap", color: f.done ? "#0e8177" : "inherit" }, children: f.done ? T("20 dollars earned", "20 dólares ganados") : T("{a} of {b} rides", "{a} de {b} viajes").replace("{a}", String(n)).replace("{b}", String(need)) })] }),
        t.jsx("div", { "aria-hidden": !0, style: { height: 8, marginTop: 8, borderRadius: 999, background: "rgba(128,128,128,.22)", overflow: "hidden" }, children: t.jsx("i", { style: { display: "block", height: "100%", width: Math.round(n / need * 100) + "%", borderRadius: 999, background: "#0e8177" } }) })] }, i); }) })
        : t.jsx("p", { "data-ow": "fr-none", className: "mt-2 px-1 text-[14.5px] leading-snug opacity-80", children: T("No friends yet. Share your link to start.", "Aún no tiene amigos aquí. Comparta su enlace para empezar.") })] }) : null] });
}
