// search v5 tests: node t/search5.test.cjs <outDir>
const fs=require('fs'),vm=require('vm'),path=require('path');
const D=process.argv[2]||'/tmp/bs5/out';
const P=fs.readFileSync(path.join(D,'PlacesAny-V5_Qm7Rt2.js'),'utf8');
const R=fs.readFileSync(path.join(D,'Request-yV5-Lp3Kd9.js'),'utf8');
const I=fs.readFileSync(path.join(D,'index-WguBc3sX.js'),'utf8');
const M=JSON.parse(fs.readFileSync(path.join(D,'app-version.json'),'utf8'));
let pass=0,fail=0;const t=(n,c)=>{if(c){pass++;console.log('PASS',n)}else{fail++;console.log('FAIL',n)}};
// T0 build id parity
const u2=(I.match(/u2="([^"]+)"/)||[])[1];
t('host id == manifest id',u2===M.buildId&&u2==='20261217220000-bilingualsearch5');
t('index points at new chunks',I.includes('Request-yV5-Lp3Kd9.js')&&I.includes('PlacesAny-V5_Qm7Rt2.js')&&!I.includes('Request-yV3-3yY8.js')&&!I.includes('PlacesAny-V4_RtIlj.js'));
t('Request imports new places chunk',R.includes('from"./PlacesAny-V5_Qm7Rt2.js"')&&!R.includes('PlacesAny-V4_RtIlj'));
// extract geo functions
const grab=(re,s=P)=>{const m=s.match(re);if(!m)throw new Error('missing '+re);return m[0]};
const code=[grab(/const OWCONT=\{[^}]*\};/),grab(/const OWCC=\{\};[^\n]*/),grab(/const OWTRANS=\{[^\n]*/),grab(/function owGeoCont\([^\n]*/),grab(/function owAnchCont\([^\n]*/),grab(/function owOKV\([^\n]*/)].join('\n');
const ctx={};vm.createContext(ctx);vm.runInContext(code+';this.owOKV=owOKV;this.owAnchCont=owAnchCont;this.owGeoCont=owGeoCont;',ctx);
const {owOKV,owAnchCont}=ctx;
const ruPlan={main:'ru',cont:ctx.eval?undefined:undefined};
vm.runInContext('this.RUCONT=OWCC.ru',ctx);
const plan={main:'ru',cont:ctx.RUCONT};
const moscow={cc:'ru',lat:55.75,lng:37.62},vlad={cc:'ru',lat:43.12,lng:131.89},nocoord={cc:'ru',lat:null,lng:null},nan={cc:'ru',lat:NaN,lng:NaN};
const allow=new Set(['ru','by','ua','de','fr','kz','cn']);const prim=new Set(['ru']);
// anchor in Moscow -> Europe
const ctM=owAnchCont(plan,{lat:()=>55.75,lng:()=>37.6});
t('anchor Moscow => EU',ctM==='EU');
t('Moscow eligible (EU anchor)',owOKV(moscow,allow,prim,ctM)===true);
t('Vladivostok ineligible (EU anchor, despite primary ru)',owOKV(vlad,allow,prim,ctM)===false);
t('missing coordinates ineligible',owOKV(nocoord,allow,prim,ctM)===false);
t('NaN coordinates ineligible',owOKV(nan,allow,prim,ctM)===false);
const ctV=owAnchCont(plan,{lat:43.1,lng:131.9});
t('anchor Vladivostok => AS',ctV==='AS');
t('Vladivostok eligible (AS anchor)',owOKV(vlad,allow,prim,ctV)===true);
t('Moscow ineligible (AS anchor)',owOKV(moscow,allow,prim,ctV)===false);
t('no anchor: falls back to default continent, still geometry-checked',owOKV(vlad,allow,prim,owAnchCont(plan,null))===(ctx.RUCONT==='AS'));
// non-transcontinental
const co={cc:'co',lat:6.24,lng:-75.58},de={cc:'de',lat:52.5,lng:13.4};
const allowCO=new Set(['co','ve','ec','pe','pa','br']);
t('Medellin eligible for CO',owOKV(co,allowCO,new Set(['co']),'SA')===true);
t('Berlin not eligible for CO scope',owOKV(de,allowCO,new Set(['co']),'SA')===false);
t('primary-country shortcut removed from owOKV',!/function owOKV[^\n]*pr&&pr\.has/.test(P));
t('selection handler + row filter both use owOKV with derived continent',/owOKV\(vc,al,pr,ct\)/.test(P)&&/owOKV\(ccs\[i\],owAllow,owPrimS,owCt\)/.test(P)&&/owContR\.current=owCt/.test(P));
t('Enter key routes through Z()',/e\.key==="Enter"&&k>=0&&\(e\.preventDefault\(\),Z\(y\[k\]\)\)/.test(P));
// Request chunk helpers executed in a stub
const fn=n=>{const i=R.indexOf('function '+n+'(');let d=0,j=R.indexOf('{',i);for(let k=j;k<R.length;k++){if(R[k]==='{')d++;else if(R[k]==='}'){d--;if(d===0)return R.slice(i,k+1)}}throw new Error('fn '+n)};
const mk=(state)=>{const sandbox={...state,a:(e,en,es)=>e==='en'?en:es,e:state.lang||'en',OWDG:{current:state.OWDG||{}},setPV:x=>{sandbox.pv=x},pv:null};vm.createContext(sandbox);vm.runInContext([fn('OWGL'),fn('OWGG'),fn('OWHG'),fn('OWVD')].join('\n')+';this.OWGL=OWGL;this.OWGG=OWGG;this.OWHG=OWHG;this.OWVD=OWVD;',sandbox);return sandbox};
const gd=(id,cc,lat,lng,cont='SA',scope='U1')=>({id,scope,country:cc,lat,lng,cont});
// Max retest 2: CO pickup + typed Berlin drop-off
let s=mk({P:'U1',i:'Calle 10, Medellin',d:[],u:'Berlin',VI:{c:'CO',l:'Calle 10, Medellin',s:'place'},OWDG:{'Calle 10, Medellin':gd('p1','CO',6.2,-75.5)}});
t('CO pickup + typed Berlin => field error, no guard',s.OWVD()==='Pick the drop-off from the list.');
s=mk({P:'U1',lang:'co',i:'Calle 10, Medellin',d:[],u:'Berlin',VI:{c:'CO'},OWDG:{'Calle 10, Medellin':gd('p1','CO',6.2,-75.5)}});
t('Spanish error text',s.OWVD()==='Elija el destino de la lista.');
s=mk({P:'U1',i:'Calle 10, Medellin',d:[],u:'Carrera 43A, Medellin',VI:{c:'CO'},OWDG:{'Calle 10, Medellin':gd('p1','CO',6.2,-75.5),'Carrera 43A, Medellin':gd('d1','CO',6.21,-75.57)}});
t('valid Medellin quote passes',s.OWVD()===null);
s=mk({P:'U1',i:'Calle 10, Medellin',d:['Parque Lleras','Typed stop'],u:'Carrera 43A, Medellin',VI:{c:'CO'},OWDG:{'Calle 10, Medellin':gd('p1','CO',6.2,-75.5),'Parque Lleras':gd('s1','CO',6.2,-75.56),'Carrera 43A, Medellin':gd('d1','CO',6.21,-75.57)}});
t('typed (unverified) stop blocked',s.OWVD()==='Pick each stop from the list.');
s=mk({P:'U1',i:'Calle 10, Medellin',d:[],u:'Berlin Mitte',VI:{c:'CO'},OWDG:{'Calle 10, Medellin':gd('p1','CO',6.2,-75.5),'Berlin Mitte':gd('d9','DE',52.5,13.4,'EU')}});
t('stale EU drop-off under CO pickup blocked (continent mismatch)',s.OWVD()==='Pick the drop-off from the list.');
s=mk({P:'U1',i:'X',d:[],u:'Y',VI:{c:'CO'},OWDG:{'X':gd('p','CO',6,-75),'Y':gd('d','CO',6,-75,'SA','OTHERUSER')}});
t('guard from other scope rejected',s.OWVD()==='Pick the drop-off from the list.');
s=mk({P:'U1',i:'X',d:[],u:'Y',VI:{c:'CO'},OWDG:{'X':gd('p','CO',6,-75),'Y':gd('d','CO',NaN,-75)}});
t('guard with non-finite coordinates rejected',s.OWVD()==='Pick the drop-off from the list.');
// ordering: validation precedes the create RPC and returns
const oe=R.slice(R.indexOf('async function oe(){'));
t('OWVD check precedes De() call and returns',oe.indexOf('const OWBAD=OWVD();if(OWBAD){w(OWBAD);return}')>0&&oe.indexOf('OWVD()')<oe.indexOf('await De('));
t('stale-addresses check sits between geocode and create',oe.indexOf('OWCUR.current!==OWSN0')>0&&oe.indexOf('OWCUR.current!==OWSN0')<oe.indexOf('await De('));
t('unverified geocode fallbacks gone for stops and drop-off',!/OWGP\[1\]|OWGP\[2\]/.test(oe)&&!/OWGEO\(u\.trim|OWGEO\(n\.trim/.test(oe));
// reload: persist + hydrate
const live=mk({P:'U1',i:'Calle 10, Medellin',d:['Parque Lleras'],u:'Carrera 43A, Medellin',VI:{c:'CO'},OWDG:{'Calle 10, Medellin':gd('p1','CO',6.2,-75.5),'Parque Lleras':gd('s1','CO',6.2,-75.56),'Carrera 43A, Medellin':gd('d1','CO',6.21,-75.57)}});
const saved=JSON.parse(JSON.stringify({pu:'Calle 10, Medellin',st:['Parque Lleras'],dr:'Carrera 43A, Medellin',gg:live.OWGG()}));
const re=mk({P:'U1',i:saved.pu,d:saved.st,u:saved.dr,VI:{c:'CO'},OWDG:{}});
re.OWHG(saved);
t('reload restores exact ids',re.OWDG.current['Calle 10, Medellin'].id==='p1'&&re.OWDG.current['Parque Lleras'].id==='s1'&&re.OWDG.current['Carrera 43A, Medellin'].id==='d1');
t('reload restores identical coordinates',re.OWDG.current['Parque Lleras'].lat===6.2&&re.OWDG.current['Parque Lleras'].lng===-75.56&&re.OWDG.current['Carrera 43A, Medellin'].lng===-75.57);
t('reload restores pickup country/source from place, not geocode',re.pv&&re.pv.c==='CO'&&re.pv.s==='place'&&re.pv.l==='Calle 10, Medellin');
t('restored form passes validation',re.OWVD()===null);
// edited label after save => not restored
const ed=mk({P:'U1',i:saved.pu,d:saved.st,u:'Carrera 43A, Medellin EDITED',VI:{c:'CO'},OWDG:{}});ed.OWHG(saved);
t('drop-off edited after reload is blocked until re-picked',ed.OWVD()==='Pick the drop-off from the list.');
// stop order preserved
const two=mk({P:'U1',i:'A',d:['S1','S2'],u:'Z',VI:{c:'CO'},OWDG:{'A':gd('a','CO',1,1),'S1':gd('s1','CO',2,2),'S2':gd('s2','CO',3,3),'Z':gd('z','CO',4,4)}});
const sv2=JSON.parse(JSON.stringify({pu:'A',st:['S2','S1'],dr:'Z',gg:two.OWGG()}));
t('persisted stop guards are position-bound (swap => labels mismatch dropped)',(()=>{const x=mk({P:'U1',i:'A',d:['S2','S1'],u:'Z',VI:{c:'CO'},OWDG:{}});x.OWHG(sv2);return !x.OWDG.current['S2']&&!x.OWDG.current['S1']&&x.OWDG.current['Z']})());
// tamper: wrong scope, bad country, NaN
const bad={pu:'A',st:[],dr:'Z',gg:{pu:{l:'A',g:gd('a','co',1,1)},st:[],dr:{l:'Z',g:gd('z','CO',1,1,'SA','EVIL')}}};
const bx=mk({P:'U1',i:'A',d:[],u:'Z',VI:null,OWDG:{}});bx.OWHG(bad);
t('tampered draft (lowercase country / foreign scope) not hydrated',Object.keys(bx.OWDG.current).length===0&&bx.pv===null);
t('hydrate survives garbage',(()=>{const x=mk({P:'U1',i:'A',d:[],u:'Z',OWDG:{}});x.OWHG({gg:'zzz'});x.OWHG(null);x.OWHG({gg:{pu:{l:1}}});return true})());
t('persist wired into pending, retry-pending and draft saves',(R.match(/gg:OWGG\(\)/g)||[]).length===3&&R.includes('OWHG(UN)')&&R.includes('OWHG(D)'));
t('selection bumps draft save',(R.match(/setOWGT\(x=>x\+1\)/g)||[]).length===3&&R.includes(',P,OWGT]);'));
console.log(`\n${pass} passed, ${fail} failed`);process.exit(fail?1:0);
