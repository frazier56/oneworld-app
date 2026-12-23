#!/usr/bin/env python3
"""HOME3: OneRide in three screens (start page, passenger page, driver page) on top of the home2 changes, which are included here.
usage: python3 -I apply.py <app-root> [--check]      Works from any folder. Nothing is written unless every edit matches its count.
New chunk names; old files stay for open sessions. The build id is not touched. The map chunk (PickDriverMap) is not touched.
If another release renamed one of these chunks, the name the live app loads now is used as the source."""
import sys,os,re
root=sys.argv[1];chk="--check" in sys.argv;H=os.path.dirname(os.path.abspath(__file__))
rd=lambda p:open(p,encoding="utf-8",newline="").read()
def stop(m): sys.exit("STOP "+m+". Nothing written.")
def ed(name,s,E):
  for i,(a,b,*c) in enumerate(E,1):
    n=s.count(a);w=c[0] if c else 1
    if n!=w: stop(f"{name} edit {i}: expected {w}, found {n}: {a[:70]!r}")
    s=s.replace(a,b)
  return s
NEW={"Home-map2.js":"Home-home3.js","Vehicle-drv2.js":"Vehicle-home3.js","RideDetail-Nav4-band1.js":"RideDetail-Nav4-home3.js",
"Drivers-map2.js":"Drivers-home3.js","OwSeats-drv2.js":"OwSeats-home3.js","Request-price1.js":"Request-home3.js","EtaUi-rider3.js":"EtaUi-home3.js","RiderStd-life2.js":"RiderStd-home3.js",
"ArrivalAck-life2.js":"ArrivalAck-home3.js","Alert2Kit-closed1.js":"Alert2Kit-home3.js"}
I="index-WguBc3sX.js"
# ---- wording: whole English sentences only (a quoted string with a space and the word rider). Codes such as "rider" or "rider_no_show" never match.
SKIP={"A driver's car and plate are shown only to a rider with an accepted ride."} # legal text, stays
LIT=re.compile(r'"((?:[^"\\\n]|\\.)*)"');W=re.compile(r"\b([Rr])ider(s?)\b")
SW=lambda t:W.sub(lambda m:("Passenger" if m[1]=="R" else "passenger")+m[2],t)
def words(s,only=None):
  got=set()
  def f(m):
    t=m[1]
    if not W.search(t) or " " not in t.strip() or t in SKIP or "\u00b7" in t or re.search(r"[{}]\s*(?:return|=>)|=>|className",t): return m[0]
    if only is not None and t not in only: return m[0]
    got.add(t);return '"'+SW(t)+'"'
  return LIT.sub(f,s),got
IMP=re.compile(r'["\'`]\.?/?([A-Za-z0-9_.-]+\.js)["\'`]')
def walk(src=lambda f:None):
  seen={};q=[I]
  while q:
    f=q.pop()
    if f in seen: continue
    t=src(f)
    if t is None:
      p=os.path.join(root,f)
      if not os.path.isfile(p): continue
      t=rd(p)
    seen[f]=set(IMP.findall(t));q+=seen[f]
  return seen
live=walk();REAL={};SIG={"Home-map2.js":"function OwPresence("}
for f in NEW:
  if f in live: REAL[f]=f;continue
  pre=re.escape(f.rsplit("-",1)[0]);c=[g for g in live if re.fullmatch(pre+r"-[A-Za-z0-9_]+\.js",g) and SIG.get(f,"") in rd(os.path.join(root,g))]
  if len(c)!=1: stop(f"{f}: the live app loads {c or 'nothing like it'}")
  REAL[f]=c[0]
S={f:rd(os.path.join(root,REAL.get(f,f))) for f in list(NEW)+[I]}
used=set();out={}
for f in NEW:
  S[f],g=words(S[f]);used|=g
if len(used)<50: stop(f"wording: only {len(used)} sentences found")
# the other languages look a sentence up by its English text, so the same sentences change in the dictionary too
EXTRA={"How was {0} as a rider?","Riders choose you by your photo and your words. Next: your car.","Sent for review. Riders can find you once you're approved.","The ride hasn't started yet. The rider marks Started once in the car.","Riders will no longer see you as a driver.","In cash, or the rider pays by card in the app. Paid in the app, OneRide keeps 20 percent."}
S[I],gi=words(S[I],used|EXTRA)
miss=EXTRA-gi
if miss: stop("wording in the main file not found: "+"; ".join(sorted(miss)))
S[I]=ed("dictionary",S[I],[(',Rider:["Fahrgast"',',Passenger:["Fahrgast"')])
# ---- home
h=S["Home-map2.js"]
cut=lambda s,a,b:s[s.index(a):s.index(b,s.index(a))]
E=[('import { g as M, m as C, i as j, owMM as OWMM } from "./data-i6rylKAl.js";\n','import { g as M, m as C, i as j, owMM as OWMM } from "./data-i6rylKAl.js";\nimport { a as OWSEG } from "./FormKit-CdaQpvDx.js";\n'),
("function q() {\n",rd(os.path.join(H,"home_view.js"))+"function q() {\n"),
("    o = g(async () => (i ? C(i) : null), [i]),\n","    [OWRD, owRdAgain] = useOwRides(i),\n    o = OWRD.v,\n    [owHint, owSetHint] = OWR.useState(owSideHint),\n    owAuto = OWR.useRef({ u: null, v: null }),\n"),
('    n = OWV || (owCar ? "driver" : "rider"),\n',"@@N@@"),
("      (OWV || owCar !== void 0) && n !== n0 && m(n);\n    }, [i, n, n0, OWV, owCar]),","      owReady && n !== n0 && m(n);\n    }, [i, n, n0, owReady]),"),
]
h=ed("home",h,E)
# what decides the side needs the ride lists, so it moves below them
h=h.replace("@@N@@","")
sync=cut(h,"    owSync = OWR.useEffect(","    c = ((o == null");h=h.replace(sync,"")
h=ed("home",h,[("    f = [\n      s(\n        a,\n        \"You ask a driver, with your stops and time.\"","""    owNoCar = OWCX.u === i && OWCX.s === "empty",
    owStart = useOwStarted(i, owNoCar),
    owHasDrv = !!i && (!!owCar || OWV === "driver" || owHint === "driver" || c.length > 0 || x.length > 0 || owStart === !0),
    owPaxLive = owActive.length > 0,
    owCarSet = OWCX.u === i && OWCX.s !== "load",
    owSettled = !i || (owCarSet && OWRD.s !== "load" && (!owNoCar || owStart !== null)),
    owPick = (() => {
      if (!i) return "rider";
      if (owHint) return owHint;
      if (OWV) return OWV;
      if (owAuto.current.u === i) return owAuto.current.v;
      return owHasDrv && !owPaxLive ? "driver" : "rider";
    })(),
    owReady = !i || !!owHint || !!OWV || owSettled || owAuto.current.u === i,
    owLatch = OWR.useEffect(() => {
      if (i && owSettled && !OWV && !owHint && owAuto.current.u !== i) owAuto.current = { u: i, v: owPick };
    }),
    n = owHasDrv ? owPick : "rider",
"""+sync+"""    owGo = (nx) => {
      if (nx === n) return;
      try {
        OWK && localStorage.setItem(OWK, nx);
      } catch {}
      ((OWHNT = { v: null, t: 0 }), owSetHint(null), owSetB((z) => z + 1), m(nx));
    },
    owWait = !owHasDrv ? 0 : n === "driver" ? owActive.length + owResv.length : c.length + x.length,
    owLine = !owWait
      ? null
      : n === "driver"
        ? owActive.some((r) => r.status !== "open")
          ? s(a, "You have an active ride as a passenger.", "Tiene un viaje activo como pasajero.")
          : owActive.length
            ? s(a, "Your ride request as a passenger is still open.", "Su solicitud como pasajero sigue abierta.")
            : s(a, "You have a reserved ride as a passenger.", "Tiene un viaje reservado como pasajero.")
        : c.length
          ? c.length === 1
            ? s(a, "1 ride request is waiting for your answer.", "1 solicitud de viaje espera su respuesta.")
            : s(a, "{n} ride requests are waiting for your answer.", "{n} solicitudes de viaje esperan su respuesta.").replace("{n}", String(c.length))
          : s(a, "You have a ride to drive.", "Tiene un viaje para conducir."),
    owHist =
      i &&
      e.jsx(d, {
        to: l("oneride", "/history"),
        "data-vaia-target": "oneride-history",
        "data-ow": "rides-see-history",
        className: "ow-tap mt-2 flex min-h-11 w-fit items-center justify-start px-1 text-left text-[13.5px] font-bold underline underline-offset-4",
        children: s(a, "See ride history", "Ver historial de viajes"),
      }),
    f = [
      s(
        a,
        \"You ask a driver, with your stops and time.\"""")])
# page body
a0=h.index('  return e.jsxs("div", {\n    className: "pb-10",');b0=h.index("/* life2: the driver sees why rides are paused");body=h[a0:b0]
req=cut(body,"              n === \"driver\" &&\n                c.length > 0","              n !== \"driver\" &&\n                owActive.length > 0")
pax=cut(body,"              n !== \"driver\" &&\n                owActive.length > 0","              i &&\n                e.jsx(d, {\n                  to: l(\"oneride\", \"/history\")")
need=cut(body,"                  n !== \"driver\" &&\n                    owActive.length === 0","                  n === \"driver\" &&\n                    e.jsxs(\"section\", {\n                      className: \"card mt-3 !p-4 lg:mt-4")
drv=cut(body,"                  n === \"driver\" &&\n                    e.jsxs(\"section\", {\n                      className: \"card mt-3 !p-4 lg:mt-4","                  n === \"driver\" &&\n                    i &&\n                    owCar &&\n                    e.jsx(OwRst")
rest=cut(body,"                  n === \"driver\" &&\n                    i &&\n                    owCar &&\n                    e.jsx(OWR.Suspense, {\n                      fallback: null,\n                      children: e.jsx(OwSeatsPrompt","                ],\n              }),\n            ],\n          }),\n          e.jsxs(\"section\", {\n            className: \"mt-5 lg:sticky")
how=cut(body,"          e.jsxs(\"section\", {\n            className: \"mt-5 lg:sticky","        ],\n      }),\n    ],\n  });\n}")
btn0=need.index("                        e.jsx(d, {\n                          to: l(\"oneride\", \"/drivers\")");btn1=need.index("                      ],\n                    }),",btn0)
need=need[:btn0]+"""                        OWPDMUI() &&
                          e.jsx(d, {
                            to: l("oneride", "/map"),
                            "data-ow": "pdm-entry",
                            className: "btn-primary mt-3 flex w-full items-center justify-center text-center lg:mt-auto",
                            style: { minHeight: 48 },
                            children: s(a, "Pick on map", "Elegir en el mapa"),
                          }),
                        e.jsx(d, {
                          to: l("oneride", "/drivers"),
                          "data-vaia-target": "oneride-see-drivers",
                          "data-ow": "ride-see-list",
                          className: OWPDMUI()
                            ? "btn-ghost ow-tap mt-2 flex w-full items-center justify-center text-center"
                            : "btn-primary mt-3 flex w-full items-center justify-center text-center lg:mt-auto",
                          style: { minHeight: 48 },
                          children: s(a, "See the list", "Ver la lista"),
                        }),
"""+need[btn1:]
hdr=lambda t:t
page='''  return e.jsxs("div", {
    className: "pb-10",
    children: [
      e.jsx(k, { children: s(a, "Rides", "Viajes") }),
      e.jsx(y, {}),
      owReady && owHasDrv && e.jsx(OwSides, { a, n, wait: owWait, line: owLine, hot: n !== "driver" && c.length > 0, onPick: owGo }),
      !owReady
        ? e.jsxs("div", { "data-ow": "rides-loading", "aria-busy": !0, className: "mt-3 space-y-3", children: [e.jsx("div", { className: "card ow-shimmer h-[48px]" }), e.jsx("div", { className: "card ow-shimmer h-[150px]" }), e.jsx("div", { className: "card ow-shimmer h-[150px]" })] })
        : n === "driver"
          ? e.jsxs("div", {
              "data-ow": "rides-driver",
              className: "lg:mx-auto lg:max-w-[720px]",
              children: [
                e.jsx(OwPresence, {
                  lang: a,
                  userId: i,
                  noCar: owNoCar,
                  mid: e.jsxs(e.Fragment, {
                    children: [
                      owCar && e.jsx(OwRst, { lang: a, userId: i }, "rst" + i),
                      owErr,
@@REQ@@                    ],
                  }),
                }, i),
@@DRV@@@@REST@@                owHist,
              ],
            })
          : e.jsxs("div", {
              "data-ow": "rides-passenger",
              className: "lg:mt-3 lg:grid lg:grid-cols-[minmax(0,1fr)_400px] lg:items-start lg:gap-8",
              children: [
                e.jsxs("div", {
                  className: "min-w-0",
                  children: [
                    owErr,
@@PAX@@@@NEED@@                    owHist,
                    !owHasDrv &&
                      e.jsx(d, {
                        to: l("oneride", "/vehicle"),
                        "data-vaia-target": "oneride-add-car",
                        "data-ow": "ride-become-driver",
                        className: "ow-tap flex min-h-11 w-fit items-center px-1 text-left text-[13.5px] font-semibold opacity-75",
                        children: s(a, "Have a car? Drive with OneRide", "¿Tiene carro? Conduzca con OneRide"),
                      }),
                  ],
                }),
@@HOW@@              ],
            }),
    ],
  });
}
'''
drv=ed("driver card",drv,[("ow-tap ow-edge mt-3 flex w-full items-center justify-center gap-2 rounded-xl border py-3","ow-tap ow-edge mt-3 flex w-full items-center justify-center gap-2 rounded-xl border px-4 py-3")])
for k,v in dict(REQ=req,DRV=drv,REST=rest,PAX=pax,NEED=need,HOW=how).items(): page=page.replace("@@"+k+"@@",v)
h=h[:a0]+'''  const owErr =
    i && OWRD.s === "err"
      ? e.jsxs("div", {
          role: "alert",
          "data-ow": "rides-load-error",
          className: "card mt-3 flex items-center justify-between gap-3 !p-3",
          children: [
            e.jsx("p", { className: "min-w-0 text-[13.5px] font-bold leading-snug", children: s(a, "Your rides didn't load.", "Sus viajes no cargaron.") }),
            e.jsx("button", { type: "button", onClick: owRdAgain, className: "ow-tap ow-edge min-h-11 shrink-0 rounded-xl border px-4 text-[13.5px] font-bold", children: s(a, "Try again", "Intentar de nuevo") }),
          ],
        })
      : null;
'''+page+h[b0:]
# online first, city below the requests: one state, two cards
P0=h.index("function OwPresence(");P1=h.index("function p({ title: a");pr=h[P0:P1]
r0=pr.index('  return e.jsxs("section", {\n    "data-ow": "driver-presence-card"')
auto=cut(pr[r0:],"              auto &&\n","              e.jsxs(\"div\", {\n                \"data-ow\": \"presence-online-row\"")
lerr=cut(pr[r0:],'e.jsxs("div", {\n            role: "alert",\n            "data-ow": "presence-load-error"','        : e.jsxs("div", {\n            className: "mt-3 space-y-3"').rstrip()
fields=cut(pr[r0:],'              e.jsxs("label", {\n                className: "block"','              err &&\n')
saveb=cut(pr[r0:],'              msg === "stale" &&','            ],\n          }),\n    ],\n  });')
pr=pr[:r0]+'''  const eP = (at) =>
      err && (errAt === at || errAt === "both")
        ? e.jsx("p", { role: "alert", "data-ow": "presence-error", className: "mt-2 text-[13px] font-semibold text-red-600 dark:text-red-400", children: err })
        : null,
    okP = (at) =>
      msg === !0 && okAt === at
        ? e.jsx("p", { role: "status", "data-ow": "presence-saved", className: "mt-2 text-[13px] font-bold text-teal-deep dark:text-teal", children: s(a, "Saved ✓", "Guardado ✓") })
        : null,
    wait = ld === "load",
    shown = on && !none; /* never saved before: not online yet, whatever the form starts with */
  return e.jsxs(e.Fragment, {
    children: [
      e.jsxs("section", {
        "data-ow": "driver-online-card",
        className: "card mt-3 !p-4",
        "aria-busy": wait,
        style: !wait && ld !== "err" && shown && !noCar ? { boxShadow: "inset 0 0 0 2px var(--teal,#15C2B2)" } : void 0,
        children: [
          ld === "err"
            ? '''+lerr+'''
            : e.jsxs(e.Fragment, {
                children: [
'''+auto+'''                  e.jsxs("div", {
                    "data-ow": "presence-online-row",
                    style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 14, minHeight: 60 },
                    children: [
                      e.jsxs("span", {
                        style: { minWidth: 0 },
                        children: [
                          e.jsx("span", { className: "block text-[22px] font-extrabold leading-tight", "data-ow": "presence-state", children: wait ? s(a, "Checking…", "Revisando…") : shown ? s(a, "Online", "En línea") : s(a, "Offline", "Desconectado") }),
                          e.jsx("span", { className: "mt-1 block text-[13.5px] leading-snug opacity-75", "data-ow": "presence-line", children: wait ? "\\u00a0" : noCar ? s(a, "Add your car so passengers can see you.", "Agregue su carro para que los pasajeros lo vean.") : none ? s(a, "Enter your city below and tap Save to go online.", "Escriba su ciudad abajo y toque Guardar para conectarse.") : on ? s(a, "Passengers can see you and ask you for rides.", "Los pasajeros pueden verlo y pedirle viajes.") : s(a, "Passengers can't see you.", "Los pasajeros no lo ven.") }),
                        ],
                      }),
                      e.jsx("button", {
                        type: "button",
                        role: "switch",
                        "data-ow": "presence-online",
                        "aria-checked": shown,
                        "aria-label": s(a, "Online", "En línea"),
                        disabled: busy || wait,
                        onClick: () => flip(!shown),
                        style: { position: "relative", flex: "0 0 auto", width: 64, height: 48, padding: 0, border: 0, background: "transparent", cursor: "pointer", opacity: wait ? 0.4 : 1 },
                        children: e.jsx("span", {
                          style: { position: "absolute", top: 6, left: 2, width: 60, height: 36, borderRadius: 999, background: shown && !wait ? "var(--teal,#15C2B2)" : "rgba(128,128,128,.45)", transition: "background .15s" },
                          children: e.jsx("span", { style: { position: "absolute", top: 3, left: shown && !wait ? 27 : 3, width: 30, height: 30, borderRadius: "50%", background: "#fff", boxShadow: "0 1px 3px rgba(0,0,0,.35)", transition: "left .15s" } }),
                        }),
                      }),
                    ],
                  }),
                  eP("on"),
                  okP("on"),
                ],
              }),
        ],
      }),
      mid,
      ld === "err"
        ? null
        : e.jsxs("section", {
            "data-ow": "driver-presence-card",
            className: "card mt-3 !p-4",
            children: [
              e.jsx("h2", { className: "text-[16px] font-extrabold", children: s(a, "Where you drive", "Dónde conduce usted") }),
              e.jsx("p", { className: "mt-1 text-[13.5px] leading-relaxed opacity-70", children: s(a, "Passengers see your city. Going away? Set the date you are back.", "Los pasajeros ven su ciudad. ¿Se va de viaje? Indique la fecha en que regresa.") }),
              e.jsxs("div", {
                className: "mt-3 space-y-3",
                "aria-busy": wait,
                children: [
'''+fields+'''              eP("where"),
              okP("where"),
'''+saveb+'''                ],
              }),
            ],
          }),
    ],
  });
}
'''
pr=ed("presence",pr,[("function OwPresence({ lang: a, userId: uid }) {","function OwPresence({ lang: a, userId: uid, noCar, mid }) {"),
("    [err, setErr] = R.useState(null),\n","    [err, setErr0] = R.useState(null),\n    [errAt, setErrAt] = R.useState(\"where\"),\n    [okAt, setOkAt] = R.useState(\"where\"),\n    [none, setNone] = R.useState(!1),\n    atR = R.useRef(\"where\"),\n    cityR = R.useRef(null),\n    setErr = (v, at) => {\n      (setErrAt(at || atR.current), setErr0(v));\n    },\n"),
('  async function save() {\n    if (lock.current || busy) return;\n','  async function save() {\n    if (lock.current || busy) return;\n    ((atR.current = "where"), setOkAt("where"));\n'),
('  async function flip(nx) {\n    if (lock.current || busy) return;\n','  async function flip(nx) {\n    if (lock.current || busy) return;\n    ((atR.current = "on"), setOkAt("on"));\n'),
('      mark("on");\n      return setErr(s(a, "Enter the city where you drive, then go online.", "Escriba la ciudad donde conduce y luego conéctese."));','      mark("on");\n      setTimeout(() => {\n        const q = cityR.current;\n        q && (q.focus({ preventScroll: !0 }), q.scrollIntoView({ block: "center" }));\n      }, 0);\n      return setErr(s(a, "Enter the city where you drive, then go online.", "Escriba la ciudad donde conduce y luego conéctese."), "both");'),
('        const d = r && r.data;\n        if (d) {','        const d = r && r.data;\n        setNone(!d);\n        if (d) {'),
('      if (r && r.error) throw r.error;\n      setAuto(!1);\n','      if (r && r.error) throw r.error;\n      setAuto(!1);\n      setNone(!1);\n',2),
('                    "data-ow": "presence-city",\n','                    "data-ow": "presence-city",\n                    ref: cityR,\n'),
])
h=h[:P0]+pr+h[P1:]
S["Home-map2.js"]=h
S["RideDetail-Nav4-band1.js"]=ed("detail",S["RideDetail-Nav4-band1.js"],[('t(d,"Rider","Pasajero")','t(d,"Passenger","Pasajero")')])
# ---- driver application: plain radio buttons
RAD='''/* home2: a plain radio button. No box, no fill; the whole label is the target. */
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
'''
v=S["Vehicle-drv2.js"]
o0=v.index('  const opt = (x, en, es) =>\n    a.jsxs("button", {\n      type: "button",\n      role: "radio",');o1=v.index('  return a.jsxs("div", {\n    "data-ow": "ride-hist",',o0)
if v.count('  const opt = (x, en, es) =>')!=1: stop("vehicle: history answers")
v=v[:o0]+'  const opt = (x, en, es) => a.jsx(OWRB, { on: v === x, ow: "ride-hist-" + x, off: bz, tab: v === x || (!v && x === "yes"), pick: () => void pick(x), children: t(e, en, es) });\n'+v[o1:]
b0=v.index('              a.jsx("button", {\n                type: "button",\n                "data-ow": "ride-standards-yes"');b1=v.index("            ],\n          }),\n          stdY === 2",b0)
v=v[:b0]+'''              a.jsx(OWRB, { on: stdY === 1, ow: "ride-standards-yes", tab: stdY !== 2, pick: () => setStdY(1), children: t(e, "Yes", "Sí") }),
              a.jsx(OWRB, { on: stdY === 2, ow: "ride-standards-no", tab: stdY === 2, pick: () => setStdY(2), children: t(e, "No", "No") }),
'''+v[b1:]
S["Vehicle-drv2.js"]=ed("vehicle",v,[('className: "mt-3 grid grid-cols-2 gap-2", children: [opt("yes", "Yes", "Sí"), opt("no", "No", "No")]','className: "mt-1 flex flex-wrap gap-x-6", onKeyDown: owRadKey, children: [opt("yes", "Yes", "Sí"), opt("no", "No", "No")]'),
('            role: "group",\n            "aria-labelledby": "ow-std-q",\n            className: "mt-2 flex gap-2",','            role: "radiogroup",\n            "aria-labelledby": "ow-std-q",\n            onKeyDown: owRadKey,\n            className: "mt-1 flex flex-wrap gap-x-6",'),
("function OwHist({ e, o, c, locked }) {",RAD+"function OwHist({ e, o, c, locked }) {")])
exec(compile(rd(os.path.join(H,"home3.py")),"home3.py","exec"))
# ---- file names
for f in S:
  for a,b in NEW.items(): S[f]=re.sub(r"(?<![A-Za-z0-9_-])"+re.escape(REAL[a]),b,S[f])
for a,b in NEW.items():
  if f"/{b}" not in "".join(S.values()): stop("nothing loads "+b)
inv={v:k for k,v in NEW.items()};old=set(REAL.values())
for f,g in walk(lambda f:S.get(inv.get(f,f))).items():
  if g&old: stop(f"{f} still loads {sorted(g&old)}")
if not chk:
  for f,t in S.items(): open(os.path.join(root,NEW.get(f,f)),"w",encoding="utf-8",newline="").write(t)
print("home3",len(NEW),"new files,",len(used|gi),"sentences,","checked" if chk else "written")
if "--words" in sys.argv: print("\n".join(sorted(used|gi)))
