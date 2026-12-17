-- OneRide "My car" + admin car review. 20261218270000-mycar
-- 1) bus class  2) backend car catalog + classifier  3) class_source/class_review/photo split on ride_vehicles
-- 4) auto-class trigger (clients can no longer choose class, luxury or service type)
-- 5) driver class-change requests  6) admin RPCs  7) admin photo read policy  8) bus hidden from rider driver list
set local lock_timeout = '10s';

-- 1) bus
alter table public.ride_vehicles drop constraint ride_vehicles_confirmed_class_chk;
alter table public.ride_vehicles add constraint ride_vehicles_confirmed_class_chk
  check (confirmed_class is null or confirmed_class = any (array['regular','comfort','small_suv','large_suv','van','bus']));
alter table public.ride_vehicles drop constraint ride_vehicles_suggested_class_chk;
alter table public.ride_vehicles add constraint ride_vehicles_suggested_class_chk
  check (suggested_class is null or suggested_class = any (array['regular','comfort','small_suv','large_suv','van','bus']));
alter table public.vehicle_class_cache drop constraint vehicle_class_cache_vehicle_class_check;
alter table public.vehicle_class_cache add constraint vehicle_class_cache_vehicle_class_check
  check (vehicle_class = any (array['regular','comfort','small_suv','large_suv','van','bus']));

-- 2) normalisers + catalog
create or replace function public.ride_norm(p text) returns text language sql immutable set search_path to '' as $$
  select btrim(regexp_replace(translate(lower(coalesce(p,'')),
    'áàäâãåéèëêíìïîóòöôõúùüûñç','aaaaaaeeeeiiiiooooouuuunc'),'[^a-z0-9]+',' ','g'))
$$;
create or replace function public.ride_norm_make(p text) returns text language sql immutable set search_path to '' as $$
  select case public.ride_norm(p)
    when 'vw' then 'volkswagen' when 'chevy' then 'chevrolet' when 'mercedes benz' then 'mercedes'
    when 'mercedesbenz' then 'mercedes' when 'benz' then 'mercedes' when 'range rover' then 'land rover'
    when 'landrover' then 'land rover' when 'kia motors' then 'kia' when 'ssang yong' then 'ssangyong'
    when 'great wall motors' then 'great wall' when 'rolls royce' then 'rolls royce' when 'rollsroyce' then 'rolls royce'
    when 'bmw i' then 'bmw' when 'toyota motor' then 'toyota' when 'hyundai motor' then 'hyundai'
    else public.ride_norm(p) end
$$;

create table public.ride_vehicle_catalog (
  id bigint generated always as identity primary key,
  make_norm text not null, model_norm text not null,
  make text not null, model text not null,
  year_from smallint not null default 1980, year_to smallint not null default 2035,
  seats smallint not null check (seats between 1 and 80),
  body text not null check (body in ('car','sedan','suv','van','bus')),
  class text not null check (class in ('regular','comfort','small_suv','large_suv','van','bus')),
  luxury boolean not null default false,
  market text not null default 'both' check (market in ('us','co','both')),
  source text not null default 'seed',
  created_at timestamptz not null default now(),
  check (year_from <= year_to)
);
create index ride_vehicle_catalog_make_idx on public.ride_vehicle_catalog (make_norm);
alter table public.ride_vehicle_catalog enable row level security;
revoke all on public.ride_vehicle_catalog from anon, authenticated, public;
-- no policies on purpose: read only through ride_classify_car(); admins write through admin_ride_vehicle_set_class()

insert into public.ride_vehicle_catalog (make_norm, model_norm, make, model, year_from, year_to, seats, body, class, luxury, market)
select public.ride_norm_make(g.mk), public.ride_norm(t.m), g.mk, btrim(t.m), g.y0, g.y1, g.s,
  case g.c when 'bus' then 'bus' when 'van' then 'van' when 'small_suv' then 'suv' when 'large_suv' then 'suv' when 'comfort' then 'sedan' else 'car' end,
  g.c, g.l, g.m
from (values
('renault','logan,sandero,kwid,clio,symbol,stepway,twingo,megane,fluence,sandero stepway,logan life,logan zen,kwid e-tech,clio sport tourer,megane e-tech,zoe,twizy,symbioz,rafale,austral,duster oroch,duster 4x4,captur zen,koleos 4x4,alaskan,kardian e-tech','regular',5,false,'both',1980,2035),
('renault','duster,captur,koleos,arkana,kardian,oroch,kangoo','small_suv',5,false,'both',1980,2035),
('renault','trafic,master,traffic','van',8,false,'both',1980,2035),
('chevrolet','spark,spark gt,sail,onix,aveo,beat,joy,cavalier,corsa,celta,cruze,sonic,prisma,spin,tracker turbo,onix plus,onix turbo,joy plus,cobalt,tracker rs,montana,camaro,malibu,impala,sail ls,optra,vitara,swift,grand vitara,luv d-max,d-max,s10,colorado,silverado 1500','regular',5,false,'both',1980,2035),
('chevrolet','tracker,captiva,equinox,trax,groove,seeker,bolt euv,blazer','small_suv',5,false,'both',1980,2035),
('chevrolet','tahoe,suburban,traverse','large_suv',7,false,'both',1980,2035),
('chevrolet','express,n400,n300 van','van',8,false,'both',1980,2035),
('kia','picanto,rio,soluto,cerato,forte,pegas,ceed,rio x,cerato koup,forte5,k3,k4,morning,ray,carens,cadenza,k900,soul ev,ev3','regular',5,false,'both',1980,2035),
('kia','k5,optima,magentis,stinger,k8','comfort',5,false,'both',1980,2035),
('kia','sportage,seltos,sonet,soul,niro,stonic,ev6,xceed,niro ev,sportage hybrid,sorento hybrid 5,ev5','small_suv',5,false,'both',1980,2035),
('kia','sorento,telluride,mohave,sportage 7,ev9','large_suv',7,false,'both',1980,2035),
('kia','carnival,sedona,grand carnival,carens 7,rondo,sedona 8,carnival 11,pregio','van',8,false,'both',1980,2035),
('mazda','2,3,mazda2,mazda3,mazda3 sport,mazda3 sedan,mazda 3 touring,mazda 3 grand touring,mx-5,miata,rx-8,demio,axela,atenza,cx-4,cx-60','regular',5,false,'both',1980,2035),
('mazda','6,mazda6','comfort',5,false,'both',1980,2035),
('mazda','cx-3,cx3,cx-30,cx30,cx-5,cx5,cx-50,mx-30','small_suv',5,false,'both',1980,2035),
('mazda','cx-9,cx9,cx-90,cx90,cx-8,cx8,cx-60 phev,cx-70,cx-90 phev','large_suv',7,false,'both',1980,2035),
('toyota','corolla,yaris,etios,agya,vios,aygo,starlet','regular',5,false,'both',1980,2035),
('toyota','camry,avalon,prius,crown,mirai','comfort',5,false,'both',1980,2035),
('toyota','rav4,corolla cross,yaris cross,c-hr,chr,raize,rush,urban cruiser,crown signia,venza,bz4x,gr86,86,supra,tercel,matrix,scion tc,xb','small_suv',5,false,'both',1980,2035),
('toyota','prado,land cruiser,landcruiser,fortuner,sequoia,highlander,4runner,4 runner,hilux sw4,sw4,grand highlander,highlander hybrid,sequoia hybrid','large_suv',7,false,'both',1980,2035),
('toyota','hiace,sienna,alphard,granvia,innova,previa,proace','van',8,false,'both',1980,2035),
('nissan','versa,march,sentra,note,tiida,micra,almera,kicks play,sentra sr,sylphy,bluebird,sunny,latio,versa note,cube,rogue sport,kicks e-power,kait','regular',5,false,'both',1980,2035),
('nissan','altima,maxima,leaf','comfort',5,false,'both',1980,2035),
('nissan','kicks,qashqai,x-trail,xtrail,rogue,juke,murano,ariya,x-trail 7,xtrail 7,terra,navara','small_suv',5,false,'both',1980,2035),
('nissan','pathfinder,armada,patrol,x-terra,xterra','large_suv',7,false,'both',1980,2035),
('nissan','urvan,nv350,nv200,nv3500,serena,quest,elgrand,nv3500 passenger,nv passenger','van',8,false,'both',1980,2035),
('hyundai','i10,i20,grand i10,accent,elantra,verna,atos,hb20,i30,reina,ioniq electric,veloster,i30n,elantra n,excel,pony,getz,eon,santro,i40,grandeur,kona electric','regular',5,false,'both',1980,2035),
('hyundai','sonata,azera,ioniq,ioniq 6,genesis sedan','comfort',5,false,'both',1980,2035),
('hyundai','tucson,creta,kona,venue,ix35,bayon,ioniq 5,tucson hybrid,nexo,casper,inster,ix25,ix30','small_suv',5,false,'both',1980,2035),
('hyundai','santa fe,palisade,grand santa fe,ix55,santa fe hybrid,grand santa fe 7,custo','large_suv',7,false,'both',1980,2035),
('hyundai','staria,h1,h-1,grand starex,starex,h350','van',8,false,'both',1980,2035),
('volkswagen','gol,polo,virtus,jetta,voyage,fox,up,saveiro,vento,bora,golf,jetta gli,golf gti,golf r,beetle,scirocco,tiguan allspace,atlas cross sport,id.7,e-golf,gol trend,saveiro cross,suran,spacefox,crossfox,kombi','regular',5,false,'both',1980,2035),
('volkswagen','passat,arteon,id.3','comfort',5,false,'both',1980,2035),
('volkswagen','tiguan,t-cross,tcross,taos,nivus,t-roc,troc,id.4','small_suv',5,false,'both',1980,2035),
('volkswagen','atlas,touareg,teramont,tayron','large_suv',7,false,'both',1980,2035),
('volkswagen','transporter,caravelle,multivan,california,crafter,id. buzz','van',8,false,'both',1980,2035),
('suzuki','swift,alto,celerio,dzire,baleno,ciaz,spresso,s-presso,wagon r,swift sport,vitara brezza,grand vitara 7,xl6,brezza,jimny 5 door,s-cross hybrid,celerio x,eeco,every','regular',5,false,'both',1980,2035),
('suzuki','vitara,jimny,grand vitara,s-cross,scross,fronx,ignis','small_suv',5,false,'both',1980,2035),
('suzuki','ertiga,xl7','van',8,false,'both',1980,2035),
('honda','civic,fit,city,brio,jazz,accord crosstour,clarity,civic hatchback,civic type r,e','regular',5,false,'both',1980,2035),
('honda','accord,insight','comfort',5,false,'both',1980,2035),
('honda','hr-v,hrv,cr-v,crv,wr-v,wrv,zr-v,zrv,passport,ridgeline,element','small_suv',5,false,'both',1980,2035),
('honda','pilot,cr-v 7','large_suv',7,false,'both',1980,2035),
('honda','odyssey,elysion,stepwgn,freed','van',8,false,'both',1980,2035),
('ford','fiesta,focus,ka,figo,mondeo,festiva,ikon','regular',5,false,'both',1980,2035),
('ford','fusion,taurus','comfort',5,false,'both',1980,2035),
('ford','escape,ecosport,kuga,bronco sport,territory,edge,puma,maverick,escape hybrid,mustang mach-e,mach-e,kuga hybrid,edge st','small_suv',5,false,'both',1980,2035),
('ford','explorer,expedition,everest,bronco,expedition max,explorer st,explorer 7,everest 7,flex,excursion','large_suv',7,false,'both',1980,2035),
('ford','transit,tourneo,custom','van',8,false,'both',1980,2035),
('fiat','uno,mobi,argo,cronos,palio,siena,500,punto,strada,toro freedom,toro ranger,argo drive,cronos drive,mobi like,fiorino,qubo,panda,tipo,linea,bravo,stilo,punto evo,500x,500l,pulse abarth,fastback abarth','regular',5,false,'both',1980,2035),
('fiat','pulse,fastback,toro','small_suv',5,false,'both',1980,2035),
('fiat','ducato,doblo,scudo','van',8,false,'both',1980,2035),
('peugeot','208,206,207,301,308,2008,partner,rifter,508,408,407,307,306,3008 hybrid,2008 gt,208 gt,e-208,e-2008,408 gt,rifter 7,partner tepee,expert combi,traveller 9,boxer minibus,landtrek','regular',5,false,'both',1980,2035),
('peugeot','3008,5008,2008 suv','small_suv',5,false,'both',1980,2035),
('peugeot','traveller,expert,boxer','van',8,false,'both',1980,2035),
('citroen','c3,c4,c-elysee,berlingo,c3 aircross,c4 x,c4 picasso,c3 picasso,c5 aircross hybrid,c5 x,c6,ds3,ds4,ds5,ds7,ds 7 crossback,c-zero,ami,e-c4,xsara,saxo,c1,c2','regular',5,false,'both',1980,2035),
('citroen','c4 cactus,c5 aircross','small_suv',5,false,'both',1980,2035),
('citroen','jumpy,spacetourer,jumper,berlingo xl,berlingo multispace,grand c4 spacetourer,c4 spacetourer,spacetourer xl,jumpy combi,jumpy 9,spacetourer 9,jumper combi,jumper 9','van',8,false,'both',1980,2035),
('mitsubishi','mirage,lancer,attrage,l200,space star,mirage g4,lancer evo,galant,colt,eclipse,i-miev,l200 sportero,triton,xforce','regular',5,false,'both',1980,2035),
('mitsubishi','asx,outlander,eclipse cross,outlander sport,xpander cross,xpander','small_suv',5,false,'both',1980,2035),
('mitsubishi','montero,montero sport,pajero,pajero sport','large_suv',7,false,'both',1980,2035),
('jeep','renegade,compass,cherokee kl,grand cherokee l,grand cherokee 4xe,wrangler unlimited,wagoneer l,avenger,liberty,patriot,commander 7,gladiator rubicon','small_suv',5,false,'both',1980,2035),
('jeep','grand cherokee,wrangler,wagoneer,commander,gladiator,cherokee,grand cherokee l 3 row,wagoneer 3 row,grand wagoneer,commander 3 row','large_suv',7,false,'both',1980,2035),
('dodge','neon,attitude,dart,journey,charger,challenger,viper,journey 7,durango srt,caliber,stratus,avenger,ram van,ram wagon,sprinter dodge','regular',5,false,'both',1980,2035),
('dodge','durango,nitro','large_suv',7,false,'both',1980,2035),
('dodge','grand caravan,caravan','van',8,false,'both',1980,2035),
('chrysler','pacifica,voyager,town & country,town and country','van',8,false,'both',1980,2035),
('subaru','impreza,xv,crosstrek,wrx,brz,legacy sedan,outback wilderness,crosstrek hybrid,forester wilderness,wrx sti,levorg,justy,xv hybrid','regular',5,false,'both',1980,2035),
('subaru','legacy,outback','comfort',5,false,'both',1980,2035),
('subaru','forester,evoltis,solterra','small_suv',5,false,'both',1980,2035),
('subaru','ascent,tribeca,ascent onyx,tribeca b9','large_suv',7,false,'both',1980,2035),
('chery','arrizo,qq,tiggo 2,tiggo2,tiggo 3,tiggo 4,tiggo4,omoda 5','regular',5,false,'both',1980,2035),
('chery','tiggo 7,tiggo7,tiggo 7 pro,tiggo 2 pro,tiggo 4 pro,tiggo 7 pro max,tiggo 8 pro max,arrizo 5,arrizo 6,omoda 5 gt,omoda e5,jaecoo 7,jaecoo 6,tiggo 9','small_suv',5,false,'both',1980,2035),
('chery','tiggo 8,tiggo8,tiggo 8 pro','large_suv',7,false,'both',1980,2035),
('jac','j2,j3,j4,j5,s2,s3,js2,e-js1','regular',5,false,'both',1980,2035),
('jac','s4,s5,js4,js6,js8,refine,t8,js3,js4 pro,js6 pro,js8 pro,e-js4,refine s2,refine m4,refine m5,sunray 17,sunray bus,j7,t6,t8 pro,t9,e10x,e-j7','small_suv',5,false,'both',1980,2035),
('jac','sunray,hiace,sei 6,sei6','van',8,false,'both',1980,2035),
('mg','3,5,mg3,mg5,mg zs,zs,zs ev','regular',5,false,'both',1980,2035),
('mg','hs,rx5,mg hs,marvel r,zs hybrid,5 ev,4 ev,mg4,mg zs ev,hs plug-in,mg3 hybrid,cyberster,marvel,gloster,hector,hector plus,extender,mg6,rx8,rx5 plus,one','small_suv',5,false,'both',1980,2035),
('byd','dolphin,seagull,e1,f0,f3,e2','regular',5,false,'both',1980,2035),
('byd','han,seal','comfort',5,false,'both',1980,2035),
('byd','yuan plus,song plus,song,atto 3,tang,yuan,song pro,dolphin mini,atto 2,seal u,sealion 6,sealion 7,song l,yuan up,qin,qin plus,destroyer 05,tang ev,han ev,e6,t3,d1','small_suv',5,false,'both',1980,2035),
('geely','emgrand,gc6,coolray,cityray','regular',5,false,'both',1980,2035),
('geely','azkarra,okavango,monjaro,emgrand gl,emgrand x7,coolray sport,monjaro 7,galaxy e5,ex5,starray,tugella,geometry c,geometry a,icon,preface,boyue,binyue','small_suv',5,false,'both',1980,2035),
('haval','jolion,h6,h2,dargo,jolion pro,h6 gt,h6 hev,dargo x,h9,h7,big dog,raptor,f7,f7x,h2s,m6,h3','small_suv',5,false,'both',1980,2035),
('great wall','wingle,poer','small_suv',5,false,'both',1980,2035),
('dfsk','c31,c32,c35,glory 500,glory 560,glory 580,ix5,fengon,c37,c36,v21,k07,k01,k02,k05,k07s,v27,v29,v22,seres 3,seres 5,seres 7,glory i-auto,glory 580 pro,glory 560 pro','small_suv',5,false,'both',1980,2035),
('isuzu','d-max,dmax,mu-x,mux','large_suv',7,false,'both',1980,2035),
('ssangyong','tivoli,korando,rexton,actyon,korando c,tivoli xlv,actyon sports,rexton w,musso,musso grand,torres','small_suv',5,false,'both',1980,2035),
('gmc','yukon,acadia,terrain,savana,savana passenger,savana 3500,yukon xl,yukon denali,acadia denali,terrain denali,sierra,canyon,hummer ev,envoy','large_suv',7,false,'both',1980,2035),
('mini','cooper,one,clubman,john cooper works,cooper s,cooper se,clubman john cooper works','regular',5,false,'both',1980,2035),
('mini','countryman,paceman,countryman all4,countryman se','small_suv',5,false,'both',1980,2035),
('bmw','1 series,serie 1,114i,116i,118i,120i,125i,128i,135i,2 series,serie 2,218i,220i,228i,m2,4 series,serie 4,420i,428i,430i,3 series,serie 3,316i,318i,320i,323i,325i,328i,330i,335i,m3,i3,i4,5 series,serie 5,520i,523i,525i,528i,530i,535i,540i,550i,m5,6 series,serie 6,640i,650i,7 series,serie 7,730i,740i,750i,760i,i7,i5,8 series,serie 8,m340i,m440i,m550i,i8,2 series gran coupe,x3 m,xm','comfort',5,true,'both',1980,2035),
('bmw','x1,x2,x3,x4,ix1,ix3,z4,x5,x6,m x5,x5 m,x6 m','small_suv',5,true,'both',1980,2035),
('bmw','x7,ix,x7 m60,ix xdrive,x7 xdrive','large_suv',7,true,'both',1980,2035),
('mercedes','a-class,clase a,a180,a200,a250,b-class,clase b,b180,b200,cla,cla200,cla250,c-class,clase c,c180,c200,c250,c300,e-class,clase e,e200,e250,e300,e350,e400,s-class,clase s,s350,s400,s500,cls,amg gt,eqe,eqs,eqa','comfort',5,true,'both',1980,2035),
('mercedes','gla,glb,glc,gla200,glc250,glc300,eqb','small_suv',5,true,'both',1980,2035),
('mercedes','gle,gls,g-class,clase g,g500,g63,ml,gl,eqc','large_suv',7,true,'both',1980,2035),
('mercedes','v-class,clase v,vito,viano,sprinter,v250','van',8,true,'both',1980,2035),
('audi','a1,a3,a4,a5,a6,a7,a8,s3,s4,s5,s6,rs3,rs5,rs6,tt,e-tron gt,e-tron s,rs q8,rs q3,q4 e-tron,q6 e-tron,a5 sportback,s7,rs7,r8','comfort',5,true,'both',1980,2035),
('audi','q2,q3,q4,q5,sq5,q5 sportback,q3 sportback,sq5 sportback,q8 e-tron','small_suv',5,true,'both',1980,2035),
('audi','q7,q8,e-tron,sq7,sq8','large_suv',7,true,'both',1980,2035),
('volvo','s60,s90,v60,v90,s40,v40,c30,s80,xc90 recharge,s60 recharge,v60 cross country,v90 cross country,xc60 recharge,c40,ex30 cross country,polestar 2','comfort',5,true,'both',1980,2035),
('volvo','xc40,xc60,ex30','small_suv',5,true,'both',1980,2035),
('volvo','xc90,ex90','large_suv',7,true,'both',1980,2035),
('lexus','is,es,gs,ls,ct,is 250,is 300,es 300,es 350,rc,lc,es 300h,ls 500,ls 500h,rc f,gs f,nx 350h,rz 450e,ux 250h,is 350','comfort',5,true,'both',1980,2035),
('lexus','ux,nx,rx,rz','small_suv',5,true,'both',1980,2035),
('lexus','gx,lx,lx570,lx 570,tx,lx 600,tx 500h,gx 460','large_suv',7,true,'both',1980,2035),
('land rover','evoque,range rover evoque,discovery sport,velar,range rover velar,freelander,evoque convertible,discovery sport 7','small_suv',5,true,'both',1980,2035),
('land rover','range rover,range rover sport,discovery,defender,defender 110,defender 90,defender 130,range rover autobiography,range rover long,range rover sport svr,discovery 5,discovery 4,lr4,lr3','large_suv',7,true,'both',1980,2035),
('jaguar','xe,xf,xj,f-type','comfort',5,true,'both',1980,2035),
('jaguar','f-pace,e-pace,i-pace','small_suv',5,true,'both',1980,2035),
('porsche','macan,cayenne,macan ev,cayenne coupe,cayenne e-hybrid,cayenne turbo','small_suv',5,true,'both',1980,2035),
('porsche','panamera,taycan,718,911,boxster,cayman,taycan cross turismo,taycan sport turismo,panamera sport turismo','comfort',4,true,'both',1980,2035),
('cadillac','ats,cts,ct4,ct5,ct6,xts,cts-v,ct5-v,ct4-v,celestiq','comfort',5,true,'both',1980,2035),
('cadillac','xt4,xt5,lyriq','small_suv',5,true,'both',1980,2035),
('cadillac','xt6,escalade,escalade esv,escalade v,xt6 sport,xt5 sport','large_suv',7,true,'both',1980,2035),
('lincoln','mkz,continental,mks','comfort',5,true,'both',1980,2035),
('lincoln','corsair,nautilus,mkc,mkx','small_suv',5,true,'both',1980,2035),
('lincoln','aviator,navigator,mkt,navigator l,aviator grand touring,town car','large_suv',7,true,'both',1980,2035),
('genesis','g70,g80,g90,g70 sport,g80 sport,gv60 performance,gv70 electrified','comfort',5,true,'both',1980,2035),
('genesis','gv60,gv70','small_suv',5,true,'both',1980,2035),
('genesis','gv80,gv90,gv80 coupe','large_suv',7,true,'both',1980,2035),
('infiniti','q50,q60,q70,g37,q30,qx30 sport,ex35,m35,m37,fx35,fx37,g35,g25','comfort',5,true,'both',1980,2035),
('infiniti','qx30,qx50,qx55,qx70','small_suv',5,true,'both',1980,2035),
('infiniti','qx60,qx80','large_suv',7,true,'both',1980,2035),
('acura','tlx,ilx,tsx','comfort',5,true,'both',1980,2035),
('acura','rdx,zdx','small_suv',5,true,'both',1980,2035),
('acura','mdx','large_suv',7,true,'both',1980,2035),
('tesla','model 3,model s,model 3 performance,model 3 long range,model s plaid','comfort',5,true,'both',1980,2035),
('tesla','model y,model y performance,model y long range','small_suv',5,true,'both',1980,2035),
('tesla','model x,model x plaid,model x long range','large_suv',7,true,'both',1980,2035),
('alfa romeo','giulia','comfort',5,true,'both',1980,2035),
('alfa romeo','stelvio,tonale','small_suv',5,true,'both',1980,2035),
('maserati','ghibli,quattroporte','comfort',5,true,'both',1980,2035),
('maserati','levante,grecale','small_suv',5,true,'both',1980,2035),
('bentley','bentayga,bentayga ewb','small_suv',5,true,'both',1980,2035),
('bentley','flying spur,continental gt,continental flying spur,mulsanne','comfort',4,true,'both',1980,2035),
('chevrolet','trailblazer','large_suv',7,false,'co',1980,2035),
('chevrolet','n300,nhr,luv dmax,dmax','regular',5,false,'co',1980,2035),
('renault','oroch','small_suv',5,false,'co',1980,2035),
('toyota','innova,avanza','regular',5,false,'co',1980,2035),
('toyota','fortuner sw4','large_suv',7,false,'co',1980,2035),
('mazda','bt-50,bt50','regular',5,false,'co',1980,2035),
('chevrolet','trailblazer,blazer,bolt','small_suv',5,false,'us',1980,2035),
('chevrolet','silverado,colorado','regular',5,false,'us',1980,2035),
('toyota','tacoma,tundra,innova','regular',5,false,'us',1980,2035),
('ford','f-150,f150,ranger,fusion','regular',5,false,'us',1980,2035),
('ram','1500,2500','regular',5,false,'us',1980,2035),
('nissan','frontier,titan','regular',5,false,'us',1980,2035),
('honda','ridgeline','regular',5,false,'us',1980,2035),
('toyota','grand highlander','large_suv',7,false,'both',2024,2035),
('toyota','sienna hybrid,noah,voxy,estima,wish','van',7,false,'both',1980,2035),
('toyota','hiace commuter,hiace van,hiace 15,granvia van,quantum,hi ace','van',14,false,'both',1980,2035),
('toyota','coaster,coaster bus,coaster 22,coaster 30','bus',22,false,'both',1980,2035),
('honda','odyssey hybrid,shuttle,mobilio,n-box','van',7,false,'both',1980,2035),
('nissan','urvan 15,urvan nv350,caravan','van',14,false,'both',1980,2035),
('hyundai','h1 van,h-1 van,grand starex 12,h350 van','van',12,false,'both',1980,2035),
('hyundai','county,county bus,universe,aero,solati,mighty bus','bus',25,false,'both',1980,2035),
('kia','k2500 bus,granbird,combi','bus',18,false,'both',1980,2035),
('chevrolet','orlando,zafira,city express,express 15,express passenger,monza,express 3500,express 12,express 15 passenger','van',12,false,'both',1980,2035),
('chevrolet','nqr bus,npr bus,nkr bus,nqr,nlr','bus',20,false,'both',1980,2035),
('ford','transit connect,tourneo connect,transit custom,tourneo custom,galaxy,s-max,c-max,b-max,grand c-max','van',7,false,'both',1980,2035),
('ford','transit passenger,transit 15,transit 350,transit minibus,e-350,econoline','van',12,false,'both',1980,2035),
('ford','transit bus,transit minibus 18','bus',18,false,'both',1980,2035),
('volkswagen','touran,sharan,caddy maxi,caddy,id. buzz 7,grand california,t5 caravelle,t6 caravelle,t6.1,combi van,crafter van,transporter 9','van',9,false,'both',1980,2035),
('volkswagen','crafter bus,crafter minibus,volksbus,volkswagen bus','bus',18,false,'both',1980,2035),
('mercedes','sprinter 19,sprinter 311,sprinter 313,sprinter 415,sprinter 516,sprinter van,sprinter passenger,vito tourer,metris,marco polo','van',12,false,'both',1980,2035),
('mercedes','sprinter bus,sprinter minibus,sprinter 20,oh 1315,oh 1621,of 1721,o 500,o500,o 400,tourismo,travego,citaro,integro','bus',22,false,'both',1980,2035),
('lexus','tx 550h+,gx 550,tx 350,tx','large_suv',7,true,'both',2024,2035),
('lexus','lx 700h','large_suv',7,true,'both',2025,2035),
('tesla','cybertruck','regular',5,true,'both',1980,2035),
('rolls royce','ghost,phantom,wraith,dawn,cullinan,spectre','comfort',5,true,'both',1980,2035),
('mclaren','gt,570s','comfort',2,true,'both',1980,2035),
('lamborghini','urus','small_suv',5,true,'both',1980,2035),
('lamborghini','huracan,aventador','comfort',2,true,'both',1980,2035),
('maserati','mc20,grancabrio,granturismo','comfort',4,true,'both',1980,2035),
('aston martin','dbx','small_suv',5,true,'both',1980,2035),
('aston martin','db11,dbs','comfort',4,true,'both',1980,2035),
('aston martin','vantage','comfort',2,true,'both',1980,2035),
('jaguar','xj l,xfr,xkr,f-type r,e-type','comfort',4,true,'both',1980,2035),
('suzuki','ertiga hybrid,apv,carry van','van',7,false,'both',1980,2035),
('mazda','cx-80','large_suv',7,false,'both',2024,2035),
('mazda','mpv,biante,premacy,tribute','van',7,false,'both',1980,2035),
('mitsubishi','montero sport 7,pajero sport 7,outlander 7,xpander cross 7,delica,l300,l 300','van',7,false,'both',1980,2035),
('renault','trafic combi,trafic passenger,master combi,master minibus,espace,scenic,grand scenic,lodgy,kangoo combi','van',9,false,'both',1980,2035),
('fiat','doblo cargo,doblo combi,ducato minibus,ducato maxi,ducato 15','van',9,false,'both',1980,2035),
('fiat','ducato bus,ducato 18,iveco daily bus','bus',18,false,'both',1980,2035),
('iveco','daily,daily minibus,daily 70c,daily 50c,eurocargo,stralis','van',14,false,'both',1980,2035),
('iveco','bus,minibus,daily bus,crossway,irisbus,evadys','bus',30,false,'both',1980,2035),
('jac','sunray van,hunter,urvan jac,jac van,hfc minibus','bus',17,false,'both',1980,2035),
('byd','tang 7,song max,m6,denza d9','large_suv',7,false,'both',1980,2035),
('great wall','poer p-series,poer 4x4,wingle 5,wingle 7,voleex c30,haval h6 gwm','regular',5,false,'both',1980,2035),
('gwm','ora good cat,ora funky cat,tank 300,tank 500,tank 700,wey 07,poer','small_suv',5,false,'both',1980,2035),
('dfsk','c37 van,k07 minivan,k07 passenger,v21 van,c31 minivan','van',7,false,'both',1980,2035),
('foton','tunland,toano,view,view cs2,view c2,gratour,sauvana,tunland g7,midi,ollin,olin bus','van',12,false,'both',1980,2035),
('foton','view bus,toano bus,auman bus','bus',20,false,'both',1980,2035),
('changan','cs15,cs35 plus,cs55 plus,cs75 plus,uni-t,uni-k,uni-v,eado,alsvin,hunter plus,deepal s07,deepal sl03,deepal,hunter,star,star 5,star 9,v3,v5,kaicene,f70','small_suv',5,false,'both',1980,2035),
('changan','star van,star 9 van,sc6350,mini van,kuayue','van',7,false,'both',1980,2035),
('jetour','x70,x70 plus,x90 plus,x90,dashing,t2,t1,x50','small_suv',5,false,'both',1980,2035),
('kaiyi','x3,x3 pro,e5,kx3','small_suv',5,false,'both',1980,2035),
('omoda','5,5 gt,c5,e5,9','small_suv',5,false,'both',1980,2035),
('jmc','vigus,vigus pro,teshun,carrying,grand avenue,boarding,conquer,ford transit jmc','van',12,false,'both',1980,2035),
('maxus','v80,v90,t60,t70,t90,d60,d90,g50,g10,g20,deliver 9,mifa 9,mifa 7,euniq 5,euniq 6,e deliver 3,t60 max','van',12,false,'both',1980,2035),
('maxus','v80 minibus,v90 minibus,maxus bus,maxus minibus','bus',18,false,'both',1980,2035),
('renault','master bus,master 17,master minibus 17','bus',17,false,'both',1980,2035),
('yutong','zk6122,zk6129,zk6100,zk6858,zk6118,e12,e10,u12,t7,bus,city bus,coach','bus',40,false,'both',1980,2035),
('king long','xmq6127,xmq6900,xmq6129,xmq6859,xmq6112,bus,kinglong,minibus','bus',35,false,'both',1980,2035),
('higer','klq6129,klq6109,klq6119,klq6840,bus,coach','bus',35,false,'both',1980,2035),
('golden dragon','xml6102,xml6127,xml6807,xml6857,xml6957,bus,minibus,coach','bus',30,false,'both',1980,2035),
('scania','k124,k310,k360,k400,k440,k450,f94,f114,irizar,bus,touring,higer,coach,k114,k124ib,k230,n310','bus',45,false,'both',1980,2035),
('volvo','b7r,b8r,b9r,b11r,b12r,9700,9800,9900,7700,8700,ob500,bus,coach,fb','bus',45,false,'both',1980,2035),
('irizar','i6,i8,i4,century,pb,bus,coach','bus',50,false,'both',1980,2035),
('marcopolo','paradiso,viaggio,torino,volare,senior,audace,bus,coach','bus',45,false,'both',1980,2035),
('busscar','vissta buss,jum buss,el buss,bus,coach','bus',45,false,'both',1980,2035),
('agrale','ma 9.2,ma 8.5,ma 15.0,ma 17.0,bus,minibus,volare','bus',30,false,'both',1980,2035),
('volkswagen','9.150,9.160,15.190,17.230,18.320,17.260,17.280,bus,coach,worker bus','bus',40,false,'both',1980,2035),
('mercedes benz','o500,o 500,o 400,of 1721,of 1722,of 1519,oh 1621,oh 1830,oh 1721,oc 500,o 371,bus,coach,tourismo,travego,citaro,integro,sprinter bus','bus',40,false,'both',1980,2035),
('mercedes','bus,coach,minibus','bus',30,false,'both',1980,2035),
('hino','ak,fc9j,fc,gh,rk,ff,fm,gd,dutro bus,hino bus,rb,cl,300 bus,500 bus,series 300,bus,coach','bus',30,false,'both',1980,2035),
('isuzu','nqr,nqr bus,npr bus,nkr bus,nlr bus,nhr bus,npr,nkr,nlr,elf bus,journey,journey bus,turquoise,bus,coach,gala,gala mio,gala bus,visigo,ftr,fsr,frr,fvr,ftr bus','bus',25,false,'both',1980,2035),
('chevrolet','npr,nkr,nhr,fvr,ftr,fsr,bus,coach,minibus,microbus,buseta','bus',25,false,'both',1980,2035),
('mitsubishi','fuso,rosa,canter bus,canter,fuso rosa,rosa bus,fuso bus','bus',25,false,'both',1980,2035),
('nissan','civilian,civilian bus,urvan bus,nv350 bus,caravan bus,minibus','bus',26,false,'both',1980,2035),
('tata','nano,indica,tiago,tigor,nexon,harrier,safari,hexa,punch','regular',5,false,'both',1980,2035),
('tata','starbus,ultra,ultra bus,lp 909,lp 1512,lp 1618,lp 410,lp 712,winger bus,magic iris','bus',25,false,'both',1980,2035),
('tata','winger,winger van,winger 12,winger minibus','van',12,false,'both',1980,2035),
('mahindra','scorpio,xuv500,xuv700,xuv300,thar,bolero,tuv300,marazzo,kuv100,e2o,verito,xylo,alturas g4','small_suv',5,false,'both',1980,2035),
('mahindra','marazzo 7,xylo 8,bolero neo plus,tuv300 plus,scorpio n 7,xuv700 7,xuv500 7','van',8,false,'both',1980,2035),
('ssangyong','stavic,rodius,istana','van',11,false,'both',1980,2035),
('daihatsu','sirion,terios,gran max,xenia,sigra,ayla,rocky,taft,copen,move,mira,charade','regular',5,false,'both',1980,2035),
('daihatsu','gran max minibus,luxio,xenia 7,terios 7,hijet,atrai','van',7,false,'both',1980,2035),
('lada','niva,granta,vesta,xray,largus,kalina,priora,samara,2107,2110','regular',5,false,'both',1980,2035),
('smart','fortwo,forfour,eq fortwo,eq forfour,#1,#3','regular',2,false,'both',1980,2035),
('opel','astra,corsa,insignia,mokka,grandland,crossland,combo,vivaro,zafira life,vivaro life,movano,movano bus,meriva,adam,karl,agila,vectra,omega,tigra','regular',5,false,'both',1980,2035),
('seat','ibiza,leon,arona,ateca,tarraco,alhambra,toledo,cordoba,mii,cupra formentor,cupra born,cupra leon','regular',5,false,'both',1980,2035),
('skoda','fabia,rapid,octavia,superb,kamiq,karoq,kodiaq,scala,citigo,enyaq,yeti,roomster','regular',5,false,'both',1980,2035),
('ram','promaster,promaster city,promaster window van,promaster 3500,promaster minibus','van',12,false,'both',1980,2035),
('chrysler','300,200,sebring,pt cruiser,crossfire,aspen,concorde,cirrus','comfort',5,false,'both',1980,2035),
('buick','encore,envision,enclave,regal,lacrosse,verano,lucerne,cascada,envista','small_suv',5,false,'both',1980,2035),
('buick','enclave 7,enclave avenir','large_suv',7,false,'both',1980,2035),
('pontiac','g6,g8,grand prix,vibe,torrent,aztek,montana','regular',5,false,'both',1980,2035),
('saturn','vue,outlook,aura,ion,sky,relay','regular',5,false,'both',1980,2035),
('mercury','grand marquis,milan,mariner,sable,montego,mountaineer','comfort',5,false,'both',1980,2035),
('oldsmobile','alero,aurora,intrigue,silhouette,bravada','regular',5,false,'both',1980,2035),
('scion','tc,xa,xb,xd,frs,im,ia','regular',5,false,'both',1980,2035),
('saab','9-3,9-5,9-7x','comfort',5,false,'both',1980,2035),
('hummer','h2,h3,ev','large_suv',7,false,'both',1980,2035),
('polestar','2,3,4','comfort',5,false,'both',1980,2035),
('rivian','r1s,r1t,edv','large_suv',7,false,'both',1980,2035),
('lucid','air,gravity','comfort',5,false,'both',1980,2035),
('ineos','grenadier','large_suv',5,false,'both',1980,2035)
) as g(mk, toks, c, s, l, m, y0, y1), lateral unnest(string_to_array(g.toks, ',')) as t(m);

create or replace function public.ride_classify_car(p_make text, p_model text, p_year int default null, p_market text default null)
returns table(cls text, lux_eligible boolean, listed boolean, seats int, body text)
language plpgsql stable security definer set search_path to '' as $$
declare r record; q_mk text := public.ride_norm_make(p_make); q_nm text := public.ride_norm(p_model);
begin
  if q_mk = '' or q_nm = '' then
    return query select 'regular'::text, false, false, null::int, null::text; return;
  end if;
  select c.class, c.luxury, c.seats, c.body, c.year_from into r
  from public.ride_vehicle_catalog c
  where c.make_norm = q_mk
    and (p_year is null or p_year between c.year_from and c.year_to)
    and (q_nm = c.model_norm or replace(q_nm,' ','') = replace(c.model_norm,' ','')
         or q_nm like c.model_norm || ' %'
         or (length(c.model_norm) > 2 and (' ' || q_nm || ' ') like '% ' || c.model_norm || ' %'))
  order by
    case coalesce(lower(p_market),'') when 'co' then case c.market when 'co' then 0 when 'both' then 1 else 2 end
         when 'us' then case c.market when 'us' then 0 when 'both' then 1 else 2 end
         else case c.market when 'both' then 0 when 'co' then 1 else 2 end end,
    case when q_nm = c.model_norm or replace(q_nm,' ','') = replace(c.model_norm,' ','') then 100 + length(c.model_norm) else length(c.model_norm) end desc,
    (c.year_to - c.year_from) asc, c.id asc
  limit 1;
  if not found then
    return query select 'regular'::text, false, false, null::int, null::text; return;
  end if;
  return query select r.class, (r.luxury and coalesce(p_year,0) >= 2014), true, r.seats::int, r.body;
end $$;
revoke all on function public.ride_classify_car(text,text,int,text) from public, anon;
grant execute on function public.ride_classify_car(text,text,int,text) to authenticated;

-- 3) new columns on ride_vehicles
alter table public.ride_vehicles
  add column class_source text not null default 'auto' check (class_source in ('auto','admin')),
  add column class_review boolean not null default false,
  add column photo_outside_count smallint check (photo_outside_count is null or photo_outside_count between 0 and 20);
-- authenticated already holds table-wide INSERT/SELECT/UPDATE; the trigger below pins class_source/class_review/class/luxury/service_type

-- 4) auto-class trigger. Runs LAST (name sorts after the two existing guards).
create or replace function public.zz_ride_vehicles_classify() returns trigger language plpgsql
set search_path to '' as $$
declare r record; same_car boolean;
begin
  if auth.uid() is not null then            -- client write (same test the existing guards use)
    new.service_type := 'private';
    new.operation_card := null;
    if tg_op = 'UPDATE' then
      same_car := public.ride_norm(new.make) = public.ride_norm(old.make)
              and public.ride_norm(new.model) = public.ride_norm(old.model) and new.year is not distinct from old.year;
      new.photo_outside_count := old.photo_outside_count;
      if same_car then
        new.confirmed_class := old.confirmed_class; new.class_source := old.class_source; new.class_review := old.class_review;
        new.is_luxury := old.is_luxury;
        return new;
      end if;
    else
      new.photo_outside_count := null;
    end if;
    select * into r from public.ride_classify_car(new.make, new.model, new.year, null);
    new.confirmed_class := r.cls; new.class_source := 'auto'; new.class_review := not r.listed; new.is_luxury := false;
  else                                       -- server / admin path
    if new.confirmed_class is null then
      select * into r from public.ride_classify_car(new.make, new.model, new.year, null);
      new.confirmed_class := r.cls; new.class_review := coalesce(new.class_review, not r.listed);
    end if;
  end if;
  return new;
end $$;
create trigger zz_ride_vehicles_classify before insert or update on public.ride_vehicles
  for each row execute function public.zz_ride_vehicles_classify();

-- backfill existing cars (migration runs with no auth.uid(), so the server path applies)
update public.ride_vehicles v set
  confirmed_class = c.cls, class_source = 'auto', class_review = not c.listed, service_type = 'private', operation_card = null
from (select id, (public.ride_classify_car(make, model, year::int, null)).* from public.ride_vehicles) c
where c.id = v.id;

-- driver tells us how many photos were outside (so admin can split outside / inside)
create or replace function public.ride_car_photo_split_set(p_outside int) returns void
language plpgsql security definer set search_path to '' as $$
begin
  if auth.uid() is null then raise exception 'Sign in first.' using errcode = '42501'; end if;
  if p_outside is null or p_outside < 0 or p_outside > 20 then raise exception 'bad count' using errcode = '22023'; end if;
  update public.ride_vehicles set photo_outside_count = p_outside where owner_id = auth.uid()
    and photo_outside_count is distinct from p_outside;
end $$;
revoke all on function public.ride_car_photo_split_set(int) from public, anon;
grant execute on function public.ride_car_photo_split_set(int) to authenticated;

-- 5) class-change requests
create table public.ride_car_class_requests (
  id uuid primary key default gen_random_uuid(),
  vehicle_id uuid not null references public.ride_vehicles(id) on delete cascade,
  owner_id uuid not null,
  from_class text not null, from_luxury boolean not null default false,
  to_class text not null check (to_class in ('regular','comfort','small_suv','large_suv','van','bus')),
  to_luxury boolean,
  reason text not null check (char_length(reason) between 3 and 500),
  status text not null default 'pending' check (status in ('pending','approved','denied','cancelled')),
  created_at timestamptz not null default now(),
  decided_at timestamptz, decided_by uuid, decision_note text check (decision_note is null or char_length(decision_note) <= 500)
);
create unique index ride_car_class_requests_one_pending on public.ride_car_class_requests (vehicle_id) where status = 'pending';
create index ride_car_class_requests_status_idx on public.ride_car_class_requests (status, created_at);
alter table public.ride_car_class_requests enable row level security;
revoke all on public.ride_car_class_requests from anon, authenticated, public;
grant select on public.ride_car_class_requests to authenticated;
create policy ride_car_class_requests_owner_select on public.ride_car_class_requests for select to authenticated using (owner_id = auth.uid());

create or replace function public.ride_car_class_request_create(p_to text, p_luxury boolean, p_reason text) returns uuid
language plpgsql security definer set search_path to '' as $$
declare v public.ride_vehicles; rid uuid; rs text := btrim(coalesce(p_reason,''));
begin
  if auth.uid() is null then raise exception 'Sign in first.' using errcode = '42501'; end if;
  if p_to is null or p_to not in ('regular','comfort','small_suv','large_suv','van','bus') then raise exception 'Pick a car type.' using errcode = '22023'; end if;
  if char_length(rs) < 3 or char_length(rs) > 500 then raise exception 'Tell us why (3 to 500 characters).' using errcode = '22023'; end if;
  select * into v from public.ride_vehicles where owner_id = auth.uid() for update;
  if not found then raise exception 'Add your car first.' using errcode = '22023'; end if;
  if p_to = coalesce(v.confirmed_class,'regular') and coalesce(p_luxury, v.is_luxury) = v.is_luxury then
    raise exception 'That is already your car type.' using errcode = '22023';
  end if;
  update public.ride_car_class_requests set to_class = p_to, to_luxury = p_luxury, reason = rs,
         from_class = coalesce(v.confirmed_class,'regular'), from_luxury = v.is_luxury, created_at = now()
   where vehicle_id = v.id and status = 'pending' returning id into rid;
  if rid is null then
    insert into public.ride_car_class_requests (vehicle_id, owner_id, from_class, from_luxury, to_class, to_luxury, reason)
    values (v.id, auth.uid(), coalesce(v.confirmed_class,'regular'), v.is_luxury, p_to, p_luxury, rs) returning id into rid;
  end if;
  return rid;
end $$;
create or replace function public.ride_car_class_request_cancel() returns void
language plpgsql security definer set search_path to '' as $$
begin
  if auth.uid() is null then raise exception 'Sign in first.' using errcode = '42501'; end if;
  update public.ride_car_class_requests set status = 'cancelled', decided_at = now() where owner_id = auth.uid() and status = 'pending';
end $$;
revoke all on function public.ride_car_class_request_create(text,boolean,text), public.ride_car_class_request_cancel() from public, anon;
grant execute on function public.ride_car_class_request_create(text,boolean,text), public.ride_car_class_request_cancel() to authenticated;

-- 6) admin side. Internal helper: bypasses the client-only guards (they key off auth.uid()) for admin-approved changes.
create or replace function public._ride_admin_vehicle_update(p_vehicle uuid, p_class text, p_lux boolean, p_source text, p_review boolean, p_verify boolean, p_unverify boolean)
returns void language plpgsql security definer set search_path to '' as $$
declare c1 text; c2 text;
begin
  if not coalesce(public.is_platform_admin(), false) then raise exception 'Admins only.' using errcode = '42501'; end if;
  c1 := current_setting('request.jwt.claims', true); c2 := current_setting('request.jwt.claim.sub', true);
  perform set_config('request.jwt.claims', '', true); perform set_config('request.jwt.claim.sub', '', true);
  update public.ride_vehicles set
    confirmed_class = coalesce(p_class, confirmed_class), is_luxury = coalesce(p_lux, is_luxury),
    class_source = coalesce(p_source, class_source), class_review = coalesce(p_review, class_review),
    verified_at = case when p_verify then now() when p_unverify then null else verified_at end
  where id = p_vehicle;
  perform set_config('request.jwt.claims', coalesce(c1,''), true); perform set_config('request.jwt.claim.sub', coalesce(c2,''), true);
exception when others then
  perform set_config('request.jwt.claims', coalesce(c1,''), true); perform set_config('request.jwt.claim.sub', coalesce(c2,''), true);
  raise;
end $$;
revoke all on function public._ride_admin_vehicle_update(uuid,text,boolean,text,boolean,boolean,boolean) from public, anon, authenticated;

create or replace function public.admin_ride_car_class_requests(p_scope text default 'pending') returns jsonb
language plpgsql stable security definer set search_path to '' as $$
begin
  if not coalesce(public.is_platform_admin(), false) then raise exception 'Admins only.' using errcode = '42501'; end if;
  return coalesce((select jsonb_agg(x order by (x->>'created_at') desc) from (
    select jsonb_build_object('id', r.id, 'vehicle_id', r.vehicle_id, 'driver_id', r.owner_id,
      'driver_name', coalesce(p.full_name, 'Driver'), 'year', v.year, 'make', v.make, 'model', v.model, 'colour', v.colour, 'plate', v.plate,
      'from_class', r.from_class, 'from_luxury', r.from_luxury, 'to_class', r.to_class, 'to_luxury', r.to_luxury,
      'reason', r.reason, 'status', r.status, 'created_at', r.created_at, 'decided_at', r.decided_at, 'decision_note', r.decision_note) x
    from public.ride_car_class_requests r join public.ride_vehicles v on v.id = r.vehicle_id
    left join public.profiles p on p.id = r.owner_id
    where (p_scope = 'all' or (p_scope = 'pending' and r.status = 'pending') or (p_scope = 'done' and r.status in ('approved','denied')))
    order by r.created_at desc limit 200) s), '[]'::jsonb);
end $$;

create or replace function public.admin_ride_car_class_decide(p_id uuid, p_approve boolean, p_note text default null) returns text
language plpgsql security definer set search_path to '' as $$
declare r public.ride_car_class_requests; actor uuid := auth.uid(); nt text := nullif(left(btrim(coalesce(p_note,'')),500),'');
begin
  if not coalesce(public.is_platform_admin(), false) then raise exception 'Admins only.' using errcode = '42501'; end if;
  select * into r from public.ride_car_class_requests where id = p_id for update;
  if not found then raise exception 'Request not found.' using errcode = 'P0002'; end if;
  if r.status <> 'pending' then return r.status; end if;
  if p_approve then
    perform public._ride_admin_vehicle_update(r.vehicle_id, r.to_class, r.to_luxury, 'admin', false, false, false);
  end if;
  update public.ride_car_class_requests set status = case when p_approve then 'approved' else 'denied' end,
         decided_at = now(), decided_by = actor, decision_note = nt where id = p_id;
  insert into public.notifications (user_id, type, title, body, action_url, metadata)
  values (r.owner_id, 'oneride_car_type', case when p_approve then 'Car type updated' else 'Car type request answered' end,
          case when p_approve then 'Your car type is now ' || replace(r.to_class,'_',' ') || '.' else 'We kept your car type as it is.' || coalesce(' ' || nt,'') end,
          '/oneride/vehicle', jsonb_build_object('request_id', r.id, 'approved', p_approve));
  insert into public.admin_audit_log (actor_id, action, resource, metadata)
  values (actor, case when p_approve then 'ride_car_class_approve' else 'ride_car_class_deny' end, 'ride_car_class_requests:' || r.id::text,
          jsonb_build_object('vehicle_id', r.vehicle_id, 'from', r.from_class, 'to', r.to_class, 'to_luxury', r.to_luxury));
  return case when p_approve then 'approved' else 'denied' end;
end $$;

create or replace function public.admin_ride_cars(p_scope text default 'waiting') returns jsonb
language plpgsql stable security definer set search_path to '' as $$
begin
  if not coalesce(public.is_platform_admin(), false) then raise exception 'Admins only.' using errcode = '42501'; end if;
  return coalesce((select jsonb_agg(x order by (x->>'created_at') desc) from (
    select jsonb_build_object('vehicle_id', v.id, 'driver_id', v.owner_id, 'driver_name', coalesce(p.full_name, 'Driver'),
      'year', v.year, 'make', v.make, 'model', v.model, 'colour', v.colour, 'plate', v.plate,
      'class', v.confirmed_class, 'luxury', v.is_luxury, 'class_source', v.class_source, 'class_review', v.class_review,
      'verified_at', v.verified_at, 'created_at', v.created_at, 'photo_outside_count', v.photo_outside_count,
      'check', (select jsonb_build_object('id', k.id, 'status', k.status, 'reason', k.reason, 'photos', to_jsonb(k.photos), 'created_at', k.created_at)
                from public.ride_vehicle_checks k where k.vehicle_id = v.id order by k.created_at desc limit 1)) x
    from public.ride_vehicles v left join public.profiles p on p.id = v.owner_id
    where (p_scope = 'all' or (p_scope = 'waiting' and (v.verified_at is null or v.class_review))
           or (p_scope = 'approved' and v.verified_at is not null))
    order by v.created_at desc limit 200) s), '[]'::jsonb);
end $$;

create or replace function public.admin_ride_car_decide(p_vehicle uuid, p_approve boolean, p_reason text default null) returns text
language plpgsql security definer set search_path to '' as $$
declare v public.ride_vehicles; actor uuid := auth.uid(); rs text := nullif(btrim(coalesce(p_reason,'')),''); k uuid; c record; lux boolean;
begin
  if not coalesce(public.is_platform_admin(), false) then raise exception 'Admins only.' using errcode = '42501'; end if;
  select * into v from public.ride_vehicles where id = p_vehicle for update;
  if not found then raise exception 'Car not found.' using errcode = 'P0002'; end if;
  select id into k from public.ride_vehicle_checks where vehicle_id = v.id order by created_at desc limit 1;
  if p_approve then
    if v.verified_at is not null then return 'approved'; end if;
    select * into c from public.ride_classify_car(v.make, v.model, v.year::int, null);
    lux := case when v.class_source = 'auto' then c.lux_eligible else v.is_luxury end;
    perform public._ride_admin_vehicle_update(v.id, null, lux, null, null, true, false);
    if k is not null then
      update public.ride_vehicle_checks set status = 'approved', reason = null, reviewed_by = actor, reviewed_at = now() where id = k;
    end if;
  else
    if rs is null or rs not in ('not_a_car','edited','same_photo','make_model','colour','plate_not_visible','plate_mismatch','need_inside_and_outside','too_many_attempts','other') then
      raise exception 'Pick a reason.' using errcode = '22023';
    end if;
    perform public._ride_admin_vehicle_update(v.id, null, null, null, null, false, true);
    if k is not null then
      update public.ride_vehicle_checks set status = 'rejected', reason = rs, reviewed_by = actor, reviewed_at = now() where id = k;
    end if;
  end if;
  insert into public.notifications (user_id, type, title, body, action_url, metadata)
  values (v.owner_id, 'oneride_car_review', case when p_approve then 'Your car is approved' else 'Your car needs new photos' end,
          case when p_approve then 'You can drive with this car.' else 'Open My car to see what to fix.' end,
          '/oneride/vehicle', jsonb_build_object('vehicle_id', v.id, 'approved', p_approve, 'reason', rs));
  insert into public.admin_audit_log (actor_id, action, resource, metadata)
  values (actor, case when p_approve then 'ride_car_approve' else 'ride_car_reject' end, 'ride_vehicles:' || v.id::text,
          jsonb_build_object('class', v.confirmed_class, 'reason', rs));
  return case when p_approve then 'approved' else 'rejected' end;
end $$;

create or replace function public.admin_ride_vehicle_set_class(p_vehicle uuid, p_class text, p_luxury boolean, p_remember boolean default false) returns void
language plpgsql security definer set search_path to '' as $$
declare v public.ride_vehicles; actor uuid := auth.uid();
begin
  if not coalesce(public.is_platform_admin(), false) then raise exception 'Admins only.' using errcode = '42501'; end if;
  if p_class is null or p_class not in ('regular','comfort','small_suv','large_suv','van','bus') then raise exception 'Pick a car type.' using errcode = '22023'; end if;
  select * into v from public.ride_vehicles where id = p_vehicle for update;
  if not found then raise exception 'Car not found.' using errcode = 'P0002'; end if;
  perform public._ride_admin_vehicle_update(v.id, p_class, coalesce(p_luxury, v.is_luxury), 'admin', false, false, false);
  if coalesce(p_remember,false) and not exists (select 1 from public.ride_vehicle_catalog c where c.make_norm = public.ride_norm_make(v.make)
        and c.model_norm = public.ride_norm(v.model) and v.year between c.year_from and c.year_to) then
    insert into public.ride_vehicle_catalog (make_norm, model_norm, make, model, year_from, year_to, seats, body, class, luxury, market, source)
    values (public.ride_norm_make(v.make), public.ride_norm(v.model), v.make, v.model, v.year, v.year, case p_class when 'bus' then 20 when 'van' then 9 when 'large_suv' then 7 else 5 end,
            case p_class when 'bus' then 'bus' when 'van' then 'van' when 'small_suv' then 'suv' when 'large_suv' then 'suv' when 'comfort' then 'sedan' else 'car' end,
            p_class, coalesce(p_luxury, v.is_luxury), 'both', 'admin');
  end if;
  insert into public.admin_audit_log (actor_id, action, resource, metadata)
  values (actor, 'ride_car_set_class', 'ride_vehicles:' || v.id::text, jsonb_build_object('from', v.confirmed_class, 'to', p_class, 'luxury', p_luxury, 'remember', p_remember));
end $$;
revoke all on function public.admin_ride_car_class_requests(text), public.admin_ride_car_class_decide(uuid,boolean,text), public.admin_ride_cars(text),
  public.admin_ride_car_decide(uuid,boolean,text), public.admin_ride_vehicle_set_class(uuid,text,boolean,boolean) from public, anon;
grant execute on function public.admin_ride_car_class_requests(text), public.admin_ride_car_class_decide(uuid,boolean,text), public.admin_ride_cars(text),
  public.admin_ride_car_decide(uuid,boolean,text), public.admin_ride_vehicle_set_class(uuid,text,boolean,boolean) to authenticated;

-- 7) admin can read the private car photos (to show them in the admin screen)
create policy ride_vehicle_photos_admin_read on storage.objects for select to authenticated
  using (bucket_id = 'ride-vehicle-photos' and public.is_platform_admin());

-- 8) buses are not offered to riders until a bus fare is decided
create or replace function public.ride_public_drivers(p_limit integer default 50)
returns table(driver_id uuid, full_name text, photo_url text, score numeric, year smallint, make text, model text, colour text, verified boolean, public_service boolean, ride_rating numeric, ride_reviews integer)
language sql stable security definer set search_path to '' as $function$
  select v.owner_id, p.full_name, p.photo_url, p.score_v9_snapshot,
         v.year, v.make, v.model, v.colour, v.verified_at is not null, v.service_type = 'public',
         ar.rating_avg, coalesce(ar.rating_count, 0)
  from public.ride_vehicles v
  join public.profiles p on p.id = v.owner_id
  left join (select reviewee_id, round(avg(rating)::numeric, 2) rating_avg, count(*)::int rating_count
               from public.member_reviews
              where app = 'oneride' and about_role = 'driver' and revealed_at is not null
              group by reviewee_id) ar on ar.reviewee_id = v.owner_id
  where p.suspended_at is null
    and coalesce(p.admin_locked, false) = false
    and coalesce(p.is_public, true) = true
    and p.is_sample = false   -- 20261113f: demo profiles are never listed as real drivers
    and coalesce(v.confirmed_class, '') <> 'bus'   -- 20261218270000: buses hidden from riders until a bus fare exists
  order by (v.verified_at is not null) desc, p.score_v9_snapshot desc nulls last, v.created_at desc
  limit least(greatest(coalesce(p_limit, 50), 1), 100);
$function$;
