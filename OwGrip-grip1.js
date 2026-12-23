/* grip1 (Lee, 23 Dec 2026): one drag corner for every text box in the app. Three lines that follow the box's own round
   corner and a thumb-sized touch area. Drag it to any height, or tap it to open the box to fit all the text (tap again to go back).
   Boxes one line tall (chat, search) are left alone. Loaded once by the entry file, so every screen gets the same code. */
(() => {
  if (typeof window === "undefined" || window.__owGrip) return; window.__owGrip = 1;
  const SEL = "textarea,.ow-rte-body", W = 60, H = 52, OUT = 8, seen = new WeakMap(), all = new Set();
  const st = document.createElement("style");
  st.textContent = SEL.split(",").map((s) => s + "[data-ow-grip]").join(",") + "{resize:none!important}" +
    "[data-ow-grip]::-webkit-resizer{display:none}[role=separator].cursor-ns-resize{display:none!important}" +
    ".owgrip{position:absolute!important;margin:0!important;padding:0;border:0;width:" + W + "px;height:" + H + "px;z-index:5;touch-action:none;cursor:ns-resize;-webkit-tap-highlight-color:transparent;-webkit-user-select:none;user-select:none;background:none}" +
    ".owgrip i{position:absolute;right:" + (OUT + 1) + "px;bottom:" + (OUT + 1) + "px;width:40px;height:34px;pointer-events:none;-webkit-mask-image:radial-gradient(120% 120% at 100% 100%,#000 52%,transparent 78%);mask-image:radial-gradient(120% 120% at 100% 100%,#000 52%,transparent 78%)}" +
    ".owgrip svg{position:absolute;pointer-events:none;opacity:.5;transition:opacity .15s}.owgrip[data-on] svg{opacity:1}";
  document.head.appendChild(st);
  const es = () => /^(es|co)/.test(document.documentElement.lang || "") || /^(es|co)/.test((() => { try { return localStorage.getItem("ow_lang") || ""; } catch { return ""; } })());
  const solid = (e) => { for (let n = e; n && n !== document; n = n.parentElement) { const c = getComputedStyle(n).backgroundColor, m = /rgba?\(([^)]+)\)/.exec(c); if (!m) { if (c && c !== "transparent") return c; continue; } const p = m[1].split(/[ ,/]+/).map(Number); if (p.length < 4 || p[3] > 0.85) return "rgb(" + p.slice(0, 3).join(",") + ")"; } return document.documentElement.classList.contains("dark") ? "#0B0F1A" : "#fff"; };
  const place = (o) => {
    const e = o.e, g = o.g, p = e.parentElement; if (!e.isConnected || !p) return drop(o);
    if (g.parentElement !== p) p.appendChild(g);
    const w = e.offsetWidth, h = e.offsetHeight; if (!w || !h) { g.style.display = "none"; return; }
    if (!e.offsetParent) { g.style.display = "none"; return; }
    if (e.offsetParent !== p && getComputedStyle(p).position === "static") { if (![...p.children].some((c) => c !== g && getComputedStyle(c).position === "absolute")) p.style.position = "relative"; }
    const cs = getComputedStyle(e), r = Math.min(parseFloat(cs.borderBottomRightRadius) || 0, 28), off = Math.max(5, r * 0.34);
    g.style.display = ""; g.style.left = e.offsetLeft + w - W + OUT + "px"; g.style.top = e.offsetTop + h - H + OUT + "px";
    const b = g.firstChild; b.style.background = solid(e); b.style.borderBottomRightRadius = Math.max(0, r - 1) + "px";
    const v = g.lastChild; v.style.right = OUT + off + "px"; v.style.bottom = OUT + off + "px"; v.style.color = cs.color;
  };
  const drop = (o) => { o.ro.disconnect(); o.g.remove(); all.delete(o); seen.delete(o.e); };
  const setH = (o, h) => { const e = o.e; h = Math.round(h) + "px"; e.style.setProperty("max-height", "none", "important"); e.style.setProperty("min-height", h, "important"); e.style.setProperty("height", h, "important"); place(o); };
  const add = (e) => {
    if (seen.has(e)) return; const h0 = e.offsetHeight;
    if (!h0) return;                                   /* hidden: looked at again when something changes */
    if (h0 < 60 || e.rows === 1 && e.tagName === "TEXTAREA" && h0 < 70 || e.closest("[data-ow-nogrip]")) { seen.set(e, 0); return; }
    const g = document.createElement("div"); g.className = "owgrip"; g.setAttribute("data-ow", "grip"); g.setAttribute("aria-hidden", "true"); g.title = es() ? "Arrastre para agrandar" : "Drag to make it bigger";
    g.innerHTML = '<i></i><svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 3 3 18M18 9l-9 9M18 15l-3 3"/></svg>';
    const min0 = parseFloat(getComputedStyle(e).minHeight) || 0, o = { e, g, h0, min: Math.max(64, Math.min(min0 || h0, h0, 96)), open: !1 };
    let d = null;
    g.addEventListener("pointerdown", (v) => { if (v.button) return; v.preventDefault(); v.stopPropagation(); d = { y: v.clientY + scrollY, cy: v.clientY, h: e.offsetHeight, mv: !1, id: v.pointerId }; try { g.setPointerCapture(v.pointerId); } catch {} g.setAttribute("data-on", ""); });
    g.addEventListener("pointermove", (v) => { if (!d || v.pointerId !== d.id) return; const dy = v.clientY - d.cy; if (!d.mv && Math.abs(dy) < 6) return; d.mv = !0; setH(o, Math.max(o.min, Math.min(1600, d.h + v.clientY + scrollY - d.y))); });
    const end = (v) => { if (!d || v.pointerId !== d.id) return; const tap = !d.mv && v.type === "pointerup"; d = null; g.removeAttribute("data-on"); if (!tap) { o.open = !1; return; }
      if (o.open) { setH(o, o.back); o.open = !1; return; }
      o.back = e.offsetHeight; const need = e.scrollHeight + (e.offsetHeight - e.clientHeight) + 20; setH(o, Math.min(1600, e.scrollHeight > e.clientHeight + 2 ? need : o.back + 140)); o.open = !0; };
    g.addEventListener("pointerup", end); g.addEventListener("pointercancel", end); g.addEventListener("click", (v) => { v.preventDefault(); v.stopPropagation(); });
    o.ro = new ResizeObserver(() => place(o)); seen.set(e, o); all.add(o); e.setAttribute("data-ow-grip", ""); e.parentElement.appendChild(g); o.ro.observe(e); o.ro.observe(e.parentElement); place(o);
  };
  let q = 0; const scan = () => { q = 0; for (const o of [...all]) o.e.isConnected ? place(o) : drop(o); document.querySelectorAll(SEL).forEach(add); };
  const ask = () => { q || (q = requestAnimationFrame(scan)); };
  const go = () => { new MutationObserver((L) => { for (const m of L) { if (m.type === "attributes" || [...m.addedNodes, ...m.removedNodes].some((n) => n.nodeType === 1 && !n.classList.contains("owgrip"))) { ask(); return; } } }).observe(document.body, { childList: !0, subtree: !0 }); new MutationObserver(ask).observe(document.documentElement, { attributes: !0, attributeFilter: ["class"] }); addEventListener("resize", ask); document.addEventListener("transitionend", (v) => { v.target.querySelector && v.target.querySelector(SEL) && ask(); }, !0); ask(); };
  document.body ? go() : addEventListener("DOMContentLoaded", go);
})();
