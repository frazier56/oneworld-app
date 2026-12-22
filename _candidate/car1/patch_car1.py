#!/usr/bin/env python3
"""CAR1 client patch. Usage: python3 -I patch_car1.py <app dir> [source Vehicle chunk] [new chunk name]
Every edit asserts exactly one match. Works on whichever Vehicle chunk is current, so it can be re-applied after other builds."""
import sys,re,os
d=sys.argv[1]
main=os.path.join(d,'index-WguBc3sX.js');m=open(main,encoding='utf-8').read()
found=sorted(set(re.findall(r'Vehicle-[A-Za-z0-9-]+\.js',m)))
src=sys.argv[2] if len(sys.argv)>2 else found[0]
if len(sys.argv)<=2: assert len(found)==1,found
new=sys.argv[3] if len(sys.argv)>3 else 'Vehicle-car1.js'
s=open(os.path.join(d,src),encoding='utf-8').read()
def rep(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:80]); s=s.replace(a,b)
# 1. ask for the whole list (a server still on the old functions simply answers with its own maximum)
rep('OWSB.rpc("ride_car_make_search", { p_q: q, p_limit: 12 })','OWSB.rpc("ride_car_make_search", { p_q: q, p_limit: 300 })')
rep('''          p_year: yr || null,
          p_limit: 40,''','''          p_year: yr || null,
          p_limit: 300,''')
# 2. a search that never answers becomes a clear "try again", not an endless Loading
rep('''  return Promise.resolve(call).then(({ data: d, error: er }) => {
    if (er) {
      if (owAuthErr(er))''','''  /* car1: no answer in 12 seconds counts as a failed load. */
  let tmo = 0;
  const lim = new Promise((_, no) => {
    tmo = setTimeout(() => no(new Error("timeout")), 12e3);
  });
  return Promise.race([Promise.resolve(call), lim]).finally(() => clearTimeout(tmo)).then(({ data: d, error: er }) => {
    if (er) {
      if (owAuthErr(er))''')
# 3. near matches ("Zotye" while the list offers something else) must never take away "Not listed"
rep('q && !exact && st === "ok" && (kindKey !== "make" || !items.length)','q && !exact && st === "ok" && (kindKey !== "make" || !items.some((x) => owSq(x.label).startsWith(nq) || owSq(x.norm).startsWith(nq)))')
# 4. "list not available" also gets a Try again button
rep('''                        children: t(
                          e,
                          "The list is not available right now. What you typed is kept. Try again in a moment.",
                          "La lista no está disponible ahora. Lo que escribió se conserva. Intente de nuevo en un momento.",
                        ),''','''                        children: [
                          t(
                            e,
                            "The list is not available right now. What you typed is kept. ",
                            "La lista no está disponible ahora. Lo que escribió se conserva. ",
                          ),
                          a.jsx("button", {
                            type: "button",
                            onMouseDown: (ev) => ev.preventDefault(),
                            onClick: () => run(value, !0),
                            style: { textDecoration: "underline", fontWeight: 700, background: "transparent", border: 0, color: "inherit", padding: "6px 0" },
                            children: t(e, "Try again", "Reintentar"),
                          }, "r"),
                        ],''')
n=m.count(src);assert n>=1
open(os.path.join(d,new),'w',encoding='utf-8').write(s)
open(main,'w',encoding='utf-8').write(m.replace(src,new))
print('ok',src,'->',new,'references',n)
