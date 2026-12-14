import sys
SRC=sys.argv[1];DST=sys.argv[2]
s=open(SRC).read()
def rep(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:70])
    s=s.replace(a,b)
# (1) an explicit Other is manual like any other explicit pick: apply returns it as manual, Save never classifies it away
rep('if(c&&c!=="other")return{...S,__cat:c,__catM:!0}','if(c)return{...S,__cat:c,__catM:!0}')
i=s.index('async function owPCSave'); j=s.index('function owPCMsg')
new='''async function owPCSave(e,t,n,cb){owPCWr(e);
const RB=async()=>{for(let i=0;i<2;i++){let rb=null;try{rb=await owPCRead(e,1)}catch{}if(rb&&rb.error&&rb.error.code==="LATE")return"L";if(rb&&!rb.error&&rb.data)return rb.data;i<1&&await new Promise(z=>setTimeout(z,150))}return null},
FIN=async()=>{const d=await RB();if(d==="L")return!0;if(!d)return"x";cb&&cb({__cat:d.profession_category||null,__catM:owPCSrv(d)&&!!d.profession_category_manual,__catT:!1,__catU:!1,__catR:!0});return!0};
try{if(t.__catV&&!t.__catU)return await FIN();if(!t.__catT)return t.__catX&&owPCChg(t)?"x":await FIN();
const r=String(t.job_title||"").trim(),W=o=>C.from("profiles").update(o).eq("id",e);
let s=t.__cat||(t.__catU?null:owPCMatch(r))||null,cl=!1;
if(r&&(s==="other"&&!t.__catM||!s&&!t.__catU&&!t.__catM))try{const{data:o,error:i}=await C.functions.invoke("classify-profession",{body:{text:r,lang:n==="es"||n==="co"?"es":"en"}});
!i&&o&&o.category&&o.category!=="other"&&owPCats.some(g=>g[0]===o.category)&&Number(o.confidence)>=.6&&(s=o.category,cl=!0)}catch{}
const mn=!cl&&(!!s&&!!t.__catM||!s&&!!t.__catU);let fl=t.__catS||!owPCST.nf,ti=fl&&!owPCST.nt;
const B=()=>({profession_category:s||null,...fl?{profession_category_manual:mn,profession_category_stale:!1}:{},...ti?{profession_category_title:owPCNorm(r)}:{}});
let{error:u}=await W(B());
if(u&&ti&&owPCColErr(u)){owPCST.nt=!0,ti=!1;
({error:u}=await W(B()))}if(u&&fl&&!t.__catS&&owPCColErr(u)){owPCST.nf=!0,owPCST.nt=!0,fl=!1,ti=!1;
({error:u}=await W(B()))}if(u)return owPCPS(e,t),!1;
owPCPC(e),owPCWr(e);return await FIN()}catch{try{owPCPS(e,t)}catch{}return!1}}'''
s=s[:i]+new+s[j:]
# (2) copy
rep('"Your profile was saved. We could not confirm your category yet, so it will update the next time you open your profile.","Su perfil se guardó. Aún no pudimos confirmar su categoría; se actualizará la próxima vez que abra su perfil."',
    '"Your profile was saved. Category not confirmed yet; it will update the next time you open your profile.","Su perfil se guardó. Categoría sin confirmar; se actualizará la próxima vez que abra su perfil."')
rep('"Type what you do in your own words. We\'ll file it in the best-fit category when you save, and you can change it after.","Escriba lo que hace con sus propias palabras. Al guardar lo ubicamos en la categoría que mejor encaje y usted puede cambiarla después."',
    '"Type what you do in your own words. Your profile stays in Other until you pick a better-fit category.","Escriba lo que hace con sus propias palabras. Su perfil queda en Otro hasta que elija una categoría que encaje mejor."')
open(DST,'w').write(s);print(len(s))
