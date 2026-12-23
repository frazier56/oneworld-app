# part of apply.py: runs on the home2 texts in S, before the files are renamed
h=S["Home-map2.js"]
q0=h.index("function q() {");q1=h.index("/* life2: the driver sees why rides are paused")
h=h[:q0]+rd(os.path.join(H,"home3_view.js"))+h[q1:]
sb=h.index("const OwSeatsPrompt = OWR.lazy(");h=h[:sb]+h[h.index("const OWNOWMS",sb):]
h=ed("home3",h,[
('import { a as OWSEG } from "./FormKit-CdaQpvDx.js";\n',''),
('import { OwDate as OWD, OwCarStatus as OWCS, owToday as OWTD } from "./OwCarKit-ux3.js";','import { OwDate as OWD, owToday as OWTD } from "./OwCarKit-ux3.js";'),
("  s as OWSB,\n} from","  s as OWSB,\n  X as OWNAV,\n} from"),
("export { q as default };","export { q as default, useOwLists, OwPaxRides, OwHistLink, OwDriverTop };"),
# the online switch: not available until the application is in; the city lives in the driver profile
("function OwPresence({ lang: a, userId: uid, noCar, mid }) {","function OwPresence({ lang: a, userId: uid, un, mid, children }) {"),
("""    wait = ld === "load",
    shown = on && !none;""","""    wait = ld === "load" || un === "wait",
    needCity = !wait && ld !== "err" && !off && !on0 && !city.trim(),
    shown = on0;"""),
("  cur.current = { city, on, away };\n","""  cur.current = { city, on, away };
  const on0 = on && !none,
    off = un === "draft" && !on0; /* application not in yet. Whoever is online can always go offline. */
"""),
("    const c = city.trim();\n    if (on && !c)\n","    const c = city.trim(),\n      onv = off ? !1 : !!on;\n    if ((on || off) && !c)\n"),
("        p_online: !!on,\n","        p_online: onv,\n"),
("""      setAuto(!1);
      setNone(!1);
      try {
        window.dispatchEvent(new Event("ow-presence-saved"));
      } catch {}
      {
""","""      setAuto(!1);
      setNone(!1);
      setOn(onv);
      try {
        window.dispatchEvent(new Event("ow-presence-saved"));
      } catch {}
      {
"""),
("""      setTimeout(() => {
        const q = cityR.current;
        q && (q.focus({ preventScroll: !0 }), q.scrollIntoView({ block: "center" }));
      }, 0);
""",""),
("    if (lock.current || busy) return;\n    ((atR.current = \"on\")","    if (lock.current || busy || (off && nx)) return;\n    ((atR.current = \"on\")"),
("shown && !noCar ? { boxShadow","shown ? { boxShadow"),
("""noCar ? s(a, "Add your car so passengers can see you.", "Agregue su carro para que los pasajeros lo vean.") : none ? s(a, "Enter your city below and tap Save to go online.", "Escriba su ciudad abajo y toque Guardar para conectarse.") : on ?""",
 """off ? s(a, "Not available yet. Finish your driver application below, then you can go online.", "Aún no disponible. Termine su solicitud de conductor abajo y luego podrá conectarse.") : none ? s(a, "Add your city in your driver profile and tap Save to go online.", "Agregue su ciudad en su perfil de conductor y toque Guardar para conectarse.") : on ?"""),
("disabled: busy || wait,\n                        onClick: () => flip(!shown),","disabled: busy || wait || off,\n                        \"data-off\": off ? \"1\" : void 0,\n                        onClick: () => flip(!shown),"),
('cursor: "pointer", opacity: wait ? 0.4 : 1 }','cursor: off ? "not-allowed" : "pointer", opacity: wait || off ? 0.4 : 1 }'),
('                  eP("on"),\n                  okP("on"),\n',"""                  eP("on"),
                  okP("on"),
                  needCity &&
                    e.jsx("button", {
                      type: "button",
                      "data-ow": "presence-go-city",
                      onClick: () => {
                        const q = cityR.current;
                        q && (q.scrollIntoView({ block: "center" }), q.focus({ preventScroll: !0 }));
                      },
                      className: OWLNK("text-teal-deep dark:text-teal"),
                      children: s(a, "Add your city", "Agregar su ciudad"),
                    }),
"""),
("              auto &&\n","              auto && !off &&\n"),
])
# the city card becomes a section of the driver profile
c0=h.index('      mid,\n      ld === "err"\n        ? null\n        : e.jsxs("section", {\n            "data-ow": "driver-presence-card",')
c1=h.index("    ],\n  });\n}\nfunction p({ title: a",c0)
card=h[c0:c1]
card=ed("city",card,[('      mid,\n      ld === "err"\n        ? null\n        : e.jsxs("section", {','      mid,\n      children(ld === "err"\n        ? null\n        : e.jsxs("section", {'),
('            className: "card mt-3 !p-4",\n            children: [\n              e.jsx("h2", { className: "text-[16px] font-extrabold", children:','            className: "mt-7",\n            children: [\n              e.jsx("h2", { className: "font-extrabold leading-tight", style: { fontSize: "clamp(15px,4.5vw,17px)" }, children:'),
('                className: "mt-3 space-y-3",\n                "aria-busy": wait,','                className: "card mt-3 space-y-3 !p-4",\n                "aria-busy": wait,'),
])
assert card.rstrip().endswith("}),");card=card.rstrip()[:-1]+"),\n"
h=h[:c0]+card+h[c1:]
S["Home-map2.js"]=h
# ---- B: the drivers page is the passenger page
D=S["Drivers-map2.js"]
old_p='e.jsx("p",{className:"mt-1 text-[13px] opacity-65",children:i(s,"Tap a driver to see their passport, or select them to request a ride.","Toque un conductor para ver su pasaporte, o selecciónelo para pedir un viaje.")}),(hasF||OWPDMUI())&&'
m0=D.index('OWPDMUI()&&e.jsx("button",{type:"button","data-ow":"drivers-map-open"');m1=D.index('hasF&&e.jsx(OWGlassClass',m0)
D=D[:m0]+D[m1:]
S["Drivers-map2.js"]=ed("drivers",D,[(old_p,
'(OWPXH||null)&&e.jsx(OWPXR,{lang:s,uid:n,L:OWPX}),OWPXH&&OWPXN&&e.jsx(OWPXL,{lang:s}),'
'e.jsxs("p",{"data-ow":"ride-step1",className:(OWPXH&&OWPXN?"mt-3":"mt-1")+" text-[14.5px] leading-snug",children:[e.jsx("span",{className:"block",children:i(s,"Step 1: Choose your driver; the price depends on the driver.","Paso 1: Elija su conductor; el precio depende del conductor.")}),e.jsx("span",{className:"mt-1 block",children:i(s,"Tap a driver to see their passport. Select them to request a ride.","Toque un conductor para ver su pasaporte. Selecciónelo para pedir un viaje.")})]}),'
'OWPDMUI()&&e.jsxs("button",{type:"button","data-ow":"drivers-map-open",onClick:()=>OWSETMAP(!0),className:"btn-primary ow-tap mt-3 flex w-full items-center justify-center gap-2 text-center",style:{minHeight:52},children:[e.jsxs("svg",{width:20,height:20,viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:2.2,strokeLinecap:"round",strokeLinejoin:"round","aria-hidden":"true",children:[e.jsx("path",{d:"M9 4 3 6.5v13L9 17l6 2.5 6-2.5v-13L15 7 9 4Z"}),e.jsx("path",{d:"M9 4v13M15 7v12.5"})]}),i(s,"Pick on map","Elegir en el mapa")]}),'
'(hasF||OWPDMUI())&&'),
('const R3W=R3UWL();','const OWPX=OWPXU(n),OWPXH=!!n&&!c.get("to"),OWPXN=OWPX.act.length+OWPX.resv.length>0;const R3W=R3UWL();'),
('import{pdmUi as OWPDMUI}from"./pdmFlag-pdm4.js";','import{pdmUi as OWPDMUI}from"./pdmFlag-pdm4.js";import{useOwLists as OWPXU,OwPaxRides as OWPXR,OwHistLink as OWPXL}from"./Home-map2.js";'),
])
S["Drivers-map2.js"]=S["Drivers-map2.js"].replace("(OWPXH||null)&&","OWPXH&&")
# ---- no driver chosen yet: the request page goes straight to the drivers page. Anything already typed is kept.
S["Request-price1.js"]=ed("request",S["Request-price1.js"],[("/*OWPKend*/","/*OWPKend*/r.useLayoutEffect(()=>{if(!OWG||LG||UN||!P)return;OWKEEP.current=!0;T(D(\"oneride\",\"/drivers\"),{replace:!0})},[OWG,LG,!UN,P]);")])
# ---- C: the driver page
v=S["Vehicle-drv2.js"]
v0=v.index('        a.jsx(D, { children: t(e, "Driver profile setup", "Configuración del perfil de conductor") }),')
tail="      ],\n    })\n  );\n}\n"
e1=v.index(tail,v0);v1=e1+len(tail);body=v[v0:e1]
body=ed("vehicle page",body,[('a.jsx(D, { children: t(e, "Driver profile setup"','a.jsx(D, { className: "mt-7", children: t(e, "Driver profile setup"'),
('        o && a.jsx(OwGetApproved, {','        w0,\n        o && a.jsx(OwGetApproved, {')])
v=v[:v0]+"        o ? a.jsx(OWDTOP, { lang: e, userId: o, un: owUn, car: !!cR, children: owBody }) : owBody(null),\n"+tail+v[v1:]
r0='''  return (
    B(
      "save-car",'''
S["Vehicle-drv2.js"]=ed("vehicle",v,[(r0,'''  /* home3: may this member use the online switch yet? Only an application that is plainly not in says no; the server still decides. */
  const owUn =
    c === null
      ? "draft"
      : c === void 0
        ? LE
          ? null
          : "wait"
        : cR && cR.verified_at
          ? null
          : APP === void 0
            ? "wait"
            : typeof APP !== "object" || !APP || APP.approved_at || ["submitted", "edit_requested", "approved"].includes(APP.status)
              ? null
              : "draft";
  const owBody = (w0) => a.jsxs(a.Fragment, { children: [
'''+body+'''      ] });
'''+r0),
('import { B as OWBL } from "./BackLink-CLcv0jle.js";','import { B as OWBL } from "./BackLink-CLcv0jle.js";\nimport { OwDriverTop as OWDTOP } from "./Home-map2.js";')])
# ---- the main file: where the pop-up goes, and VAIA's map
S[I]=ed("main",S[I],[('{id:"ride",icon:"suv",to:we("oneride","/request")','{id:"ride",icon:"suv",to:we("oneride","/drivers")'),
('return i(E)?!1:!!ap({path:E,end:!1},s.pathname)})','return i(E)?!1:!!ap({path:E,end:!1},s.pathname)})||/^\\/rides\\/(request|map)\\b/.test(s.pathname)'),
('"oneride-history":{route:"/rides",','"oneride-history":{route:"/rides/drivers",')])
