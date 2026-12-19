#!/usr/bin/env python3
"""DIRECTPAY1 re-appliable patch. Usage: patch_dp1.py <repo-dir> <build-id>
Derives -dp1 chunks from whatever RideDetail/PayoutScreen/PayoutMethods the host index currently points at,
so it can be re-run on the newest main (or on top of PAYOUTCLEAN3) without hand merging."""
import re,sys,os,json
root=sys.argv[1]; build=sys.argv[2]
rd=lambda f:open(os.path.join(root,f),encoding='utf-8').read()
def wr(f,s): open(os.path.join(root,f),'w',encoding='utf-8').write(s)
host=rd('index-WguBc3sX.js')
rdn=re.search(r'RideDetail-Ver3-(?:pc\d+|dp\d+)\.js',host).group(0)
psn=re.search(r'PayoutScreen-5PidfUfQ-(?:pc\d+|dp\d+)\.js',host).group(0)
print('base RideDetail',rdn,'PayoutScreen',psn)

# ---------- PayoutMethods dp1: PayPal, Wise, Zelle, Nequi, Bancolombia as OPTIONAL direct-pay handles ----------
ps=rd(psn); pmn=re.search(r'PayoutMethods-D2TogUfq-(?:pc\d+|dp\d+)\.js',ps).group(0)
pm=rd(pmn)
def rep(s,a,b,n=1):
    assert s.count(a)==n,(a[:60],s.count(a)); return s.replace(a,b)
pm=rep(pm,'const B=e=>e==="paypal"||e==="wise"||e==="zelle",q=e=>e==="paypal"?"PayPal":e==="zelle"?"Zelle":"Wise",',
 'const B=e=>e==="paypal"||e==="wise"||e==="zelle"||e==="nequi"||e==="bancolombia",q=e=>e==="paypal"?"PayPal":e==="zelle"?"Zelle":e==="nequi"?"Nequi":e==="bancolombia"?"Bancolombia":"Wise",')
# validators for the two Colombian handles
pm=rep(pm,'function R(e,i){if(i==="zelle")return M(e);',
 'function R(e,i){if(i==="zelle")return M(e);if(i==="nequi"){const n=e.replace(/[\\s().+-]/g,"").replace(/^57(?=3\\d{9}$)/,"");return/^3\\d{9}$/.test(n)?n:null}if(i==="bancolombia"){const n=e.replace(/[\\s.-]/g,"");return/^\\d{9,16}$/.test(n)?n:null}')
# saved rows: avatar letter, name label, Remove for every saved handle
pm=rep(pm,'children:w==="zelle"?"Z":"↗"}','children:w==="paypal"?"P":w==="zelle"?"Z":w==="nequi"?"N":w==="bancolombia"?"B":"W"}')
pm=rep(pm,'w==="zelle"?r.jsxs("p",{className:"text-[12.5px] font-black",children:[q(w)," · ",r.jsx("span",{className:"font-semibold opacity-70",children:o(n,"On file","Registrado")})]}):r.jsx("p",{className:"text-[12.5px] font-black",children:o(n,"Saved payout link","Enlace de pago guardado")})',
 'r.jsxs("p",{className:"text-[12.5px] font-black",children:[q(w)," · ",r.jsx("span",{className:"font-semibold opacity-70",children:o(n,"Riders can see this on your ride","Los pasajeros lo ven en su viaje")})]})')
pm=rep(pm,'w==="zelle"&&r.jsx("button",{type:"button",className:"btn-ghost shrink-0 px-3 py-2 text-[12px]",disabled:P,onClick:()=>void T(c)',
 'r.jsx("button",{type:"button",className:"btn-ghost shrink-0 px-3 py-2 text-[12px]",disabled:P,onClick:()=>void T(c)')
pm=rep(pm,'y.filter(c=>c==="zelle"&&!S.some(w=>w.method_type===c))','y.filter(c=>!S.some(w=>w.method_type===c))')
pm=rep(pm,'children:["+ ",c==="zelle"?o(n,"Add Zelle","Agregar Zelle"):k(n,"Add {0} link","Agregar enlace de {0}",[q(c)])]',
 'children:["+ ",c==="zelle"||c==="nequi"||c==="bancolombia"?k(n,"Add {0}","Agregar {0}",[q(c)]):k(n,"Add {0} link","Agregar enlace de {0}",[q(c)])]')
# footer note under the add buttons (only when rails are offered): direct-pay explanation, EN + ES
pm=rep(pm,'!p&&r.jsx("p",{className:"text-[11.5px] leading-relaxed opacity-60",children:k(n,\'Our payment partner',
 'y.length>0&&r.jsx("p",{"data-ow":"direct-pay-note",className:"text-[11.5px] leading-relaxed opacity-60",children:o(n,"Optional. Riders can pay you directly with these. One World does not hold the money or charge a fee on direct payments.","Opcional. Los pasajeros pueden pagarle directamente con estos medios. One World no retiene el dinero ni cobra comisión por pagos directos.")}),!p&&r.jsx("p",{className:"text-[11.5px] leading-relaxed opacity-60",children:k(n,\'Our payment partner')
# add-form: labels, placeholders, error text, preview
pm=rep(pm,'children:e==="zelle"?o(a,"Your Zelle email or US mobile number","Su correo o celular de EE. UU. en Zelle"):e==="paypal"',
 'children:e==="nequi"?o(a,"Your Nequi mobile number","Su número de celular de Nequi"):e==="bancolombia"?o(a,"Your Bancolombia account number","Su número de cuenta Bancolombia"):e==="zelle"?o(a,"Your Zelle email or US mobile number","Su correo o celular de EE. UU. en Zelle"):e==="paypal"')
pm=rep(pm,'placeholder:e==="zelle"?"johana@email.com  ·  +1 555 123 4567"','placeholder:e==="nequi"?"300 123 4567":e==="bancolombia"?"123 456789 01":e==="zelle"?"johana@email.com  ·  +1 555 123 4567"')
pm=rep(pm,'if(!b){f(e==="zelle"?o(a,"That doesn\'t look like a Zelle address.',
 'if(!b){f(e==="nequi"?o(a,"That doesn\'t look like a Nequi number. Use the 10-digit mobile number that starts with 3.","Eso no parece un número de Nequi. Use el celular de 10 dígitos que empieza por 3."):e==="bancolombia"?o(a,"That doesn\'t look like an account number. Use 9 to 16 digits, no letters.","Eso no parece un número de cuenta. Use de 9 a 16 dígitos, sin letras."):e==="zelle"?o(a,"That doesn\'t look like a Zelle address.')
pm=rep(pm,'_&&r.jsx("p",{className:"mt-1.5 text-[11px] font-semibold text-brand",children:e==="zelle"?k(a,"People will be asked to send Zelle to {0}","Se pedirá enviar Zelle a {0}",[_]):',
 '_&&r.jsx("p",{className:"mt-1.5 text-[11px] font-semibold text-brand",children:e==="zelle"||e==="nequi"||e==="bancolombia"?k(a,"People will be asked to pay {0} to {1}","Se pedirá pagar por {0} a {1}",[E,_]):')
# the explainer sentence "A way to get paid when a card won't work" stays true; the privacy sentence mentions agreement: keep.
wr('PayoutMethods-D2TogUfq-dp1.js',pm)
ps2=ps.replace(pmn,'PayoutMethods-D2TogUfq-dp1.js')
ps2=rep(ps2,'e.jsx(l,{userId:r,productLabel:n,stripeReturnPath:s})','e.jsx(l,{userId:r,productLabel:n,stripeReturnPath:s,rails:t==="oneride"?["paypal","wise","zelle","nequi","bancolombia"]:[]})')
wr('PayoutScreen-5PidfUfQ-dp1.js',ps2)

# ---------- RideDetail dp1 ----------
r=rd(rdn)
assert r.count('function pt(')==1
r=r.replace('function pt(','function OWpt0(',1)
code=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'dp1_ride.js'),encoding='utf-8').read()
assert r.count('export{')==1
r=r.replace('export{',code+'\nexport{',1)
wr('RideDetail-Ver3-dp1.js',r)

# ---------- host + build stamp ----------
host=host.replace(rdn,'RideDetail-Ver3-dp1.js').replace(psn,'PayoutScreen-5PidfUfQ-dp1.js')
wr('index-WguBc3sX.js',host)
wr('app-version.json',json.dumps({"buildId":build,"builtAt":"2026-12-19T00:30:00.000Z"},separators=(',',':')))
print('ok')
