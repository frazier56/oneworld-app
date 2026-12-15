p='/tmp/relob/Vehicle-Ct2QWs1M.js'
s=open(p,encoding='utf8').read()
def sub1(s,old,new,label):
    n=s.count(old); assert n==1,(label,n); return s.replace(old,new)
# state for the inside deck
s=sub1(s,'[x,d]=l.useState(!1),[N,h]=l.useState(null);if(l.useEffect','[x,d]=l.useState(!1),[N,h]=l.useState(null),[owIn,owSetIn]=l.useState([]);if(l.useEffect','state')
# send both decks, each needs 3
s=sub1(s,'if(!(x||r.length<M)){d(!0),h(null);try{const u=await Q(r);','if(!(x||r.length<M||owIn.length<M)){d(!0),h(null);try{const u=await Q(r.concat(owIn));','send')
s=sub1(s,'disabled:x||r.length<M,onClick:()=>void w()','disabled:x||r.length<M||owIn.length<M,onClick:()=>void w()','btn')
# copy
s=sub1(s,'t(o,"Add 3 to 8 photos: front with the plate, back, one side, and the seats inside.","Agregue de 3 a 8 fotos: el frente con la placa, atrás, un lado y los asientos por dentro.")','t(o,"Add at least 3 photos of the outside and at least 3 of the inside. More is better, up to 4 each.","Agregue al menos 3 fotos por fuera y al menos 3 por dentro. Más es mejor, hasta 4 de cada una.")','copy')
# two decks
old='a.jsx("div",{className:"mt-3",children:a.jsx(W,{photos:r,onChange:p,folder:"car",privateBucket:"ride-vehicle-photos",lang:o,max:Z,emptyHint:t(o,"Start with the front, plate showing.","Empiece por el frente, con la placa visible.")})})'
new=('a.jsxs("div",{className:"mt-3","data-ow":"ride-car-outside",children:[a.jsx("h3",{className:"mb-2 text-[14px] font-extrabold",children:t(o,"Outside (at least 3)","Por fuera (al menos 3)")+" · "+r.length}),a.jsx(W,{photos:r,onChange:p,folder:"car",privateBucket:"ride-vehicle-photos",lang:o,max:4,emptyHint:t(o,"Start with the front, plate showing. Then the back and each side.","Empiece por el frente, con la placa visible. Luego atrás y cada lado.")})]}),'
     'a.jsxs("div",{className:"mt-4","data-ow":"ride-car-inside",children:[a.jsx("h3",{className:"mb-2 text-[14px] font-extrabold",children:t(o,"Inside (at least 3)","Por dentro (al menos 3)")+" · "+owIn.length}),a.jsx(W,{photos:owIn,onChange:owSetIn,folder:"car",privateBucket:"ride-vehicle-photos",lang:o,max:4,emptyHint:t(o,"Front seats, back seats, and the dashboard.","Asientos delanteros, asientos de atrás y el tablero.")})]})')
s=sub1(s,old,new,'decks')
open(p,'w',encoding='utf8').write(s)
print('ok')
