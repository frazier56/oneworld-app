import { j as a, W as t } from "./index-DpAwH6VP.js";

/* drv5 (Lee, 23 Dec 10:47): one sentence on the page, the rest behind an "i". */
export function owInfoOpen({ es, title, lines, action }) {
  if (document.querySelector('[data-ow="ow-info"]')) return;
  const L = (x, y) => (es ? y : x), back = document.activeElement, root = document.getElementById("root"), dk = document.documentElement.classList.contains("dark"),
    el = (n, css, x) => { const q = document.createElement(n); css && (q.style.cssText = css); x && (q.textContent = x); return q; },
    BT = "min-height:48px;width:100%;margin-top:10px;border-radius:14px;font-weight:800;font-size:15px;color:inherit;background:transparent;border:1.5px solid " + (dk ? "rgba(255,255,255,.35)" : "rgba(15,23,42,.3)");
  const bg = el("div", "position:fixed;inset:0;z-index:2147482000;background:rgba(0,0,0,.45);display:flex;align-items:flex-end;justify-content:center"),
    box = el("div", "width:100%;max-width:30rem;max-height:85vh;overflow-y:auto;overscroll-behavior:contain;border-radius:24px 24px 0 0;padding:22px 20px calc(env(safe-area-inset-bottom,0px) + 20px);background:" + (dk ? "#1E2026;color:#F3F4F6" : "#fff;color:#1f1a17"));
  bg.setAttribute("data-ow", "ow-info"); box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true"); box.setAttribute("aria-label", title); box.lang = es ? "es-CO" : "en";
  box.appendChild(el("h2", "font-size:19px;font-weight:800;line-height:1.25;margin:0 0 10px", title));
  const ul = el("ul", "margin:0;padding-left:20px;list-style:disc;font-size:15px;line-height:1.5");
  lines.forEach((x) => ul.appendChild(el("li", "margin:7px 0", x)));
  box.appendChild(ul);
  let open = !0;
  const shut = () => { if (!open) return; open = !1; removeEventListener("popstate", shut); document.removeEventListener("keydown", key, !0); bg.remove(); root && root.removeAttribute("inert"); back && back.focus && back.focus({ preventScroll: !0 }); },
    leave = () => { history.state && history.state.owInfo ? history.back() : shut(); },
    key = (q) => { if (q.key === "Escape") { q.stopPropagation(); leave(); } };
  const ok = el("button", BT, L("Close", "Cerrar")); ok.type = "button"; ok.setAttribute("data-ow", "ow-info-close"); ok.onclick = leave;
  if (action) {
    const w = el("div"), b = el("button", "min-height:44px;margin-top:10px;padding:0;border:0;background:transparent;color:inherit;font-weight:700;font-size:14px;text-decoration:underline;text-underline-offset:4px;opacity:.8", action.label);
    b.type = "button"; b.setAttribute("data-ow", "ow-info-action");
    b.onclick = () => {
      w.replaceChildren(el("p", "margin:14px 0 0;font-weight:700;font-size:15px;line-height:1.45;color:" + (dk ? "#fda4af" : "#be123c"), action.confirm));
      const y = el("button", BT, action.yes); y.type = "button"; y.setAttribute("data-ow", "ow-info-yes"); y.style.color = dk ? "#fda4af" : "#be123c"; y.style.borderColor = "#e11d48";
      y.onclick = () => { leave(); action.fn(); };
      w.appendChild(y); y.focus();
    };
    w.appendChild(b); box.appendChild(w);
  }
  box.appendChild(ok); bg.appendChild(box);
  bg.onclick = (q) => { q.target === bg && leave(); };
  try { history.pushState({ ...(history.state || {}), owInfo: 1 }, ""); } catch {}
  addEventListener("popstate", shut); document.addEventListener("keydown", key, !0);
  root && root.setAttribute("inert", ""); document.body.appendChild(bg); ok.focus({ preventScroll: !0 });
}
export function OwInfoBtn({ e, ow, title, lines, action }) {
  const es = e === "es" || e === "co" || /^es/i.test(String(e));
  return a.jsx("button", { type: "button", "data-ow": ow, "aria-label": t(e, "More about: ", "Más sobre: ") + title, onClick: (x) => { x.preventDefault(); x.stopPropagation(); owInfoOpen({ es, title, lines, action }); }, className: "ow-tap", style: { width: 44, height: 44, margin: "-10px -8px", padding: 0, border: 0, background: "transparent", color: "inherit", display: "inline-grid", placeItems: "center", flex: "none", verticalAlign: "middle" },
    children: a.jsxs("svg", { "aria-hidden": "true", viewBox: "0 0 24 24", width: 20, height: 20, fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", style: { opacity: 0.7 }, children: [a.jsx("circle", { cx: 12, cy: 12, r: 9.5 }), a.jsx("path", { d: "M12 11v6M12 7.2v.1" })] }) });
}
