/* cov1 (Lee, 26 Dec 2026, 3:46 p.m.): "the user should be able to adjust the cover". A video's cover is the picture people see on the tile and in the feed before it plays.
   The owner slides through the video and keeps a frame, or uploads a photo. New videos get a good frame by themselves. */
import { a as R, j as t, W as tr } from "./index-DpAwH6VP.js";
const wait = (el, ev, ms) => new Promise((ok, no) => { const f = () => { off(); ok(); }, b = () => { off(); no(new Error("unreadable")); }, z = setTimeout(() => { off(); no(new Error("timeout")); }, ms), off = () => { clearTimeout(z); el.removeEventListener(ev, f); el.removeEventListener("error", b); }; el.addEventListener(ev, f); el.addEventListener("error", b); });
const mk = (src, remote) => { const v = document.createElement("video"); if (remote) v.crossOrigin = "anonymous"; v.muted = !0; v.playsInline = !0; v.setAttribute("playsinline", ""); v.preload = "auto"; v.src = src; try { v.load(); } catch {} return v; };
/* an address of its own, so the browser does not hand back a copy it saved without permission to read the picture */
const own = (u) => (/^https:/.test(u) ? u + (u.includes("?") ? "&" : "?") + "cover=1" : u);
/* iPhones draw nothing until the video has played once */
const wake = async (v) => { if (v.readyState < 1) await wait(v, "loadedmetadata", 15e3); try { await Promise.race([v.play(), new Promise((_, no) => setTimeout(() => no(new Error("slow")), 4e3))]); } catch {} try { v.pause(); } catch {} };
const seek = async (v, s) => { const p = wait(v, "seeked", 9e3); v.currentTime = s; await p; if (v.readyState < 2) await wait(v, "loadeddata", 6e3).catch(() => {}); };
const draw = (v, max) => { const w = v.videoWidth, h = v.videoHeight; if (!w || !h) throw new Error("no picture"); const k = Math.min(1, max / Math.max(w, h)), c = document.createElement("canvas"); c.width = Math.round(w * k); c.height = Math.round(h * k); c.getContext("2d").drawImage(v, 0, 0, c.width, c.height); return c; };
const toFile = (c) => new Promise((ok, no) => c.toBlob((b) => (b ? ok(new File([b], "cover.jpg", { type: "image/jpeg", lastModified: Date.now() })) : no(new Error("blob"))), "image/jpeg", 0.88));
/* how much there is to see: spread of light plus color; a gray or black screen scores near zero */
const rich = (v) => { const c = draw(v, 48), d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; let n = 0, s = 0, q = 0, k = 0; for (let i = 0; i < d.length; i += 4) { const l = 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2]; n++; s += l; q += l * l; k += Math.max(d[i], d[i + 1], d[i + 2]) - Math.min(d[i], d[i + 1], d[i + 2]); } const m = s / n; return Math.sqrt(Math.max(0, q / n - m * m)) + (0.35 * k) / n - (m < 24 || m > 236 ? 30 : 0); };
/* a new upload: the richest of five moments. Never holds the upload longer than 9 seconds; null = no cover, as before. */
export async function autoCover(file) {
  const u = URL.createObjectURL(file), v = mk(u), end = Date.now() + 9e3; let best = null, top = -1e9;
  try {
    await wake(v); const d = Number.isFinite(v.duration) ? v.duration : 0;
    for (const s of [Math.min(0.4, d / 2), d * 0.12, d * 0.3, d * 0.55, d * 0.8]) { if (Date.now() > end) break; try { await seek(v, Math.max(0.05, s)); const r = rich(v); if (r > top + 4) { top = r; best = draw(v, 1280); } } catch {} }
    return best ? await toFile(best) : null;
  } catch { return null; } finally { v.removeAttribute("src"); try { v.load(); } catch {} URL.revokeObjectURL(u); }
}
const N = 7;
export default function OwCover({ lang: l, src, start = 0, onPick, onClose }) {
  const T = (a, b) => tr(l, a, b), remote = /^https:/.test(src), url = remote ? own(src) : src, ref = R.useRef(null), box = R.useRef(null), inp = R.useRef(null), want = R.useRef(null), going = R.useRef(!1);
  const [dur, setDur] = R.useState(0), [at, setAt] = R.useState(0), [film, setFilm] = R.useState([]), [photo, setPhoto] = R.useState(null), [busy, setBusy] = R.useState(!1), [bad, setBad] = R.useState(null), [ready, setReady] = R.useState(!1);
  R.useEffect(() => { const k = (e) => { if (e.key === "Escape") { e.stopImmediatePropagation(); onClose(); } }; window.addEventListener("keydown", k, !0); box.current && box.current.focus({ preventScroll: !0 }); return () => window.removeEventListener("keydown", k, !0); }, []);
  R.useEffect(() => {
    let on = !0; const v = ref.current; if (!v) return;
    (async () => { try { await wake(v); if (!on) return; const d = Number.isFinite(v.duration) ? v.duration : 0; setDur(d); await seek(v, Math.max(0.05, Math.min(start, d))); on && setReady(!0); } catch { on && setBad("read"); } })();
    const f = mk(url, remote);
    (async () => { try { await wake(f); const d = f.duration || 0; for (let i = 0; i < N && on; i++) { await seek(f, Math.max(0.05, (d * (i + 0.5)) / N)); const u = draw(f, 160).toDataURL("image/jpeg", 0.6); on && setFilm((q) => [...q, u]); } } catch {} finally { f.removeAttribute("src"); try { f.load(); } catch {} } })();
    return () => { on = !1; };
  }, [url]);
  R.useEffect(() => () => { photo && URL.revokeObjectURL(photo.url); }, [photo]);
  /* follow the thumb without piling up seeks: only the newest place counts */
  const go = async (s) => { setAt(s); setPhoto(null); want.current = s; if (going.current) return; going.current = !0; try { while (want.current != null) { const w = want.current; want.current = null; await seek(ref.current, Math.max(0.05, w)); } } catch {} going.current = !1; };
  const save = async () => { if (busy) return; setBusy(!0); setBad(null); try { let f = photo && photo.file; if (!f) { const v = ref.current; for (let i = 0; i < 40 && (going.current || v.seeking); i++) await new Promise((z) => setTimeout(z, 100)); f = await toFile(draw(v, 1280)); } await onPick(f); } catch { setBad("save"); } finally { setBusy(!1); } };
  const pill = { minHeight: 44, borderRadius: 999, border: 0, font: "inherit", fontWeight: 800, fontSize: 14.5, padding: "0 16px" };
  return t.jsxs("div", { ref: box, tabIndex: -1, role: "dialog", "aria-modal": "true", "aria-label": T("Choose the cover", "Elija la portada"), "data-ow": "cover-picker", onClick: (e) => e.stopPropagation(), style: { position: "fixed", inset: 0, zIndex: 2100, background: "#000", color: "#fff", outline: "none", display: "flex", flexDirection: "column", padding: "calc(var(--ow-sat,env(safe-area-inset-top,0px)) + 6px) 12px calc(var(--ow-sab,env(safe-area-inset-bottom,0px)) + 14px)" }, children: [
    t.jsx("style", { children: ".ow-cvr{-webkit-appearance:none;appearance:none;background:none;width:100%;height:64px;margin:0;position:absolute;inset:0;cursor:pointer;touch-action:none}.ow-cvr::-webkit-slider-runnable-track{height:64px;background:none}.ow-cvr::-webkit-slider-thumb{-webkit-appearance:none;width:44px;height:64px;border-radius:12px;border:3px solid #fff;background:rgba(255,255,255,.18);box-shadow:0 0 0 1px rgba(0,0,0,.5),0 4px 14px rgba(0,0,0,.6)}.ow-cvr::-moz-range-thumb{width:40px;height:58px;border-radius:12px;border:3px solid #fff;background:rgba(255,255,255,.18)}.ow-cvr:focus-visible{outline:2px solid #14B8A6;outline-offset:3px;border-radius:14px}" }),
    t.jsxs("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", minHeight: 48, gap: 8 }, children: [
      t.jsx("button", { type: "button", "data-ow": "cover-cancel", disabled: busy, onClick: onClose, style: { ...pill, background: "none", color: "#fff", padding: "0 6px" }, children: T("Cancel", "Cancelar") }),
      t.jsx("p", { style: { margin: 0, fontSize: 16, fontWeight: 800 }, children: T("Cover", "Portada") }),
      t.jsx("button", { type: "button", "data-ow": "cover-save", disabled: busy || (!photo && (!ready || bad === "read")), onClick: save, style: { ...pill, background: "#fff", color: "#000", opacity: busy || (!photo && !ready) ? 0.5 : 1 }, children: busy ? T("Saving…", "Guardando…") : T("Save", "Guardar") })] }),
    t.jsxs("div", { style: { position: "relative", flex: 1, minHeight: 0, margin: "8px 0 12px", display: "grid", placeItems: "center" }, children: [
      t.jsx("video", { ref, src: url, crossOrigin: remote ? "anonymous" : void 0, muted: !0, playsInline: !0, preload: "auto", tabIndex: -1, onError: () => setBad("read"), style: { position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "contain", opacity: photo ? 0 : 1 } }),
      photo ? t.jsx("img", { src: photo.url, alt: "", style: { position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "contain" } }) : null,
      !photo && !ready && !bad ? t.jsx("p", { role: "status", style: { position: "relative", fontSize: 14, fontWeight: 700, background: "rgba(0,0,0,.6)", padding: "8px 14px", borderRadius: 999 }, children: T("Opening the video…", "Abriendo el video…") }) : null,
      bad ? t.jsx("p", { role: "alert", "data-ow": "cover-bad", style: { position: "relative", maxWidth: 300, textAlign: "center", fontSize: 14.5, fontWeight: 700, lineHeight: 1.35, background: "rgba(0,0,0,.75)", padding: "12px 16px", borderRadius: 16 }, children: bad === "read" ? T("This phone can't read that video. Upload a photo instead.", "Este teléfono no puede leer ese video. Suba una foto.") : T("Couldn't save the cover. Try again.", "No se pudo guardar la portada. Intente de nuevo.") }) : null] }),
    bad === "read" ? null : t.jsxs("div", { children: [
      t.jsx("p", { style: { margin: "0 0 8px", fontSize: 13.5, fontWeight: 600, opacity: 0.8, textAlign: "center" }, children: T("Slide to the picture people see first.", "Deslice hasta la imagen que se ve primero.") }),
      t.jsxs("div", { style: { position: "relative", height: 64, borderRadius: 14, overflow: "hidden", background: "#23262E" }, children: [
        t.jsx("div", { "aria-hidden": !0, "data-ow": "cover-film", "data-n": film.length, style: { position: "absolute", inset: "4px 0", display: "flex" }, children: Array.from({ length: N }).map((_, i) => t.jsx("span", { style: { flex: 1, background: film[i] ? "center/cover url(" + film[i] + ")" : "none" } }, i)) }),
        t.jsx("input", { type: "range", className: "ow-cvr", "data-ow": "cover-slide", min: 0, max: Math.max(0.1, dur - 0.05), step: 0.05, value: at, disabled: !ready || busy, onChange: (e) => go(Number(e.target.value)), "aria-label": T("Moment of the video", "Momento del video"), "aria-valuetext": at.toFixed(1) + " s" })] })] }),
    t.jsxs("button", { type: "button", "data-ow": "cover-photo", disabled: busy, onClick: () => inp.current && inp.current.click(), style: { ...pill, minHeight: 48, marginTop: 12, width: "100%", background: "rgba(255,255,255,.14)", color: "#fff" }, children: [T("Upload a photo", "Subir una foto")] }),
    t.jsx("input", { ref: inp, type: "file", accept: "image/*", hidden: !0, "data-ow": "cover-file", onChange: (e) => { const f = e.target.files && e.target.files[0]; e.target.value = ""; if (f) { setBad((b) => (b === "save" ? null : b)); setPhoto({ file: f, url: URL.createObjectURL(f) }); } } })] });
}
