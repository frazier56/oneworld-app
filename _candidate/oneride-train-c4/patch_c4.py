# Builds the C4 Vehicle chunk from C3's chunk (3ae51f8e Vehicle-OUtMsFma.js).
# Max HOLD on C3: the photo pickers uploaded to private storage before an authoritative eligible status existed.
# C4 = ONE eligibility gate. owOk = answered (owCf) && no unknown (owUnk) && no manual re-check (owRv) && not pending (y).
# owGd() is the only guard function. Every photo write path goes through it:
#   1 picker input change/input/click/drop/paste/dragover (React capture handlers on the deck wrapper -> owBlk -> owGd)
#   2 review POST (w -> owGd)
# PhotoDeck has exactly one upload entry (hidden file input -> onFiles -> add); no drop, paste, camera or retry queue exists.
# Defence in depth: fieldset disabled + inert + input.disabled/aria-disabled set by effect; late pending read discards staged items.
import sys,hashlib,base64
src=open(sys.argv[1]).read(); out=sys.argv[2]
def rep(s,a,b,n=1):
    assert s.count(a)==n,(a,s.count(a)); return s.replace(a,b)
s=src
# effect that applies input.disabled and aria-disabled to the file inputs (runs after every render; only re-enables inputs it disabled)
s=rep(s,"[owCf,owSetCf]=l.useState(!1);if(l.useEffect(",
 "[owCf,owSetCf]=l.useState(!1),owEl=l.useRef(!1);if(l.useEffect(()=>{const s=document.querySelector('[data-ow=\"ride-car-photos\"]');if(!s)return;const ok=owEl.current;s.querySelectorAll('input[type=\"file\"]').forEach(i=>{ok?i.getAttribute(\"data-ow-g\")===\"1\"&&(i.removeAttribute(\"data-ow-g\"),i.disabled=!1,i.removeAttribute(\"aria-disabled\")):(i.disabled=!0,i.setAttribute(\"aria-disabled\",\"true\"),i.setAttribute(\"data-ow-g\",\"1\"))})}),l.useEffect(")
# React removes the disabled attribute from the picker input after mount, so an observer re-applies it for as long as the gate is closed.
s=rep(s,"l.useEffect(()=>{let u=!0;return J().then(",
 "l.useEffect(()=>{const s=document.querySelector('[data-ow=\\\"ride-car-photos\\\"]');if(!s||typeof MutationObserver!=='function')return;const fx=()=>{owEl.current||s.querySelectorAll('input[type=\\\"file\\\"]').forEach(i=>{i.disabled||(i.disabled=!0),i.setAttribute('aria-disabled','true'),i.setAttribute('data-ow-g','1')})};const mo=new MutationObserver(fx);mo.observe(s,{subtree:!0,childList:!0,attributes:!0,attributeFilter:['disabled']});fx();return()=>mo.disconnect()}),l.useEffect(()=>{let u=!0;return J().then(")
# a late pending answer discards (rejected keeps staged items) staged items
s=rep(s,"n>owA.current&&(owA.current=n,v(j),owSetUnk(!1),owSetCf(!0))",
 "n>owA.current&&(owA.current=n,v(j),owSetUnk(!1),owSetCf(!0),j&&j.status===\"needs_review\"&&(p([]),owSetIn([])))")
# the single guard function + the picker blocker
s=rep(s,"function owChk(){","function owGd(){return owEl.current===!0}function owBlk(e){owGd()||(e.stopPropagation(),e.preventDefault())}function owChk(){")
# review POST goes through the guard as well
s=rep(s,"if(!(x||owRv||owUnk||!owCf||r.length<M||owIn.length<M)){","if(!(!owGd()||x||owRv||owUnk||!owCf||r.length<M||owIn.length<M)){")
# eligibility + deck wrapper (after y is known)
s=rep(s,'const y=(i==null?void 0:i.status)==="needs_review";return a.jsxs(',
 'const y=(i==null?void 0:i.status)==="needs_review",owOk=owCf&&!owUnk&&!owRv&&!y;owEl.current=owOk;const owDk=el=>a.jsx("fieldset",{disabled:!owOk,inert:owOk?void 0:"","aria-disabled":!owOk,"aria-busy":!owOk,"data-ow-guard":owOk?"open":"closed",className:"m-0 min-w-0 border-0 p-0 disabled:opacity-60",onChangeCapture:owBlk,onInputCapture:owBlk,onClickCapture:owBlk,onDropCapture:owBlk,onPasteCapture:owBlk,onDragOverCapture:owBlk,children:el});return a.jsxs(')
s=rep(s,'a.jsx(W,{photos:r,onChange:p,folder:"car"','owDk(a.jsx(W,{photos:r,onChange:p,folder:"car"')
s=rep(s,'emptyHint:t(o,"Start with the front, plate showing. Then the back and each side.","Empiece por el frente, con la placa visible. Luego atrás y cada lado.")})]','emptyHint:t(o,"Start with the front, plate showing. Then the back and each side.","Empiece por el frente, con la placa visible. Luego atrás y cada lado.")}))]')
s=rep(s,'a.jsx(W,{photos:owIn,onChange:owSetIn,folder:"car"','owDk(a.jsx(W,{photos:owIn,onChange:owSetIn,folder:"car"')
s=rep(s,'emptyHint:t(o,"Front seats, back seats, and the dashboard.","Asientos delanteros, asientos de atrás y el tablero.")})]','emptyHint:t(o,"Front seats, back seats, and the dashboard.","Asientos delanteros, asientos de atrás y el tablero.")}))]')
# visible checking state above the decks while the first read or a manual re-check is unresolved
s=rep(s,'!y&&a.jsxs(a.Fragment,{children:[a.jsxs("div",{className:"mt-3","data-ow":"ride-car-outside"',
 '!y&&a.jsxs(a.Fragment,{children:[!owOk&&!owUnk&&a.jsx("p",{role:"status","data-ow":"ride-car-checking",className:"mt-3 text-[13px] font-semibold opacity-70",children:t(o,"Checking photos…","Revisando fotos…")}),a.jsxs("div",{className:"mt-3","data-ow":"ride-car-outside"')
open(out,'w').write(s)
h=hashlib.sha256(s.encode()).digest()
print(len(s),base64.urlsafe_b64encode(h)[:8].decode())
