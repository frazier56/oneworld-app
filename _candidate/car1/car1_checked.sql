begin;
-- oneride_car1_catalog_makes_models_search  (22 Dec 2026). Additive data + CREATE OR REPLACE of the two picker searches (same signatures, same grants, same sign-in rule).
-- No table shape, policy, grant or auth change. Rollback: car1.rollback.sql
create or replace function public.ride_car_make_search(p_q text default ''::text, p_limit integer default 12)
 returns table(make text, make_norm text)
 language plpgsql
 stable security definer
 set search_path to ''
as $function$
declare
  q   text := public.ride_norm_make(translate(left(coalesce(p_q,''), 40),'ŠšŽžČčŘřŁł','SsZzCcRrLl'));
  raw text := public.ride_norm(translate(left(coalesce(p_q,''), 40),'ŠšŽžČčŘřŁł','SsZzCcRrLl'));
  qs  text := replace(q, ' ', '');
  rs  text := replace(raw, ' ', '');
  lim integer := least(greatest(coalesce(p_limit, 12), 1), 300);
begin
  if auth.uid() is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  return query
  with k as materialized (
    select distinct public.ride_norm_make(c.make_norm) as mk from public.ride_vehicle_catalog c
  ), al(a, mk) as (values
    ('vw','volkswagen'),('vdub','volkswagen'),('volks','volkswagen'),('volkswagon','volkswagen'),('wolkswagen','volkswagen'),('volswagen','volkswagen'),
    ('chevy','chevrolet'),('chevi','chevrolet'),('chevrolette','chevrolet'),('chevrole','chevrolet'),
    ('mercedes benz','mercedes'),('mercedez','mercedes'),('mercedez benz','mercedes'),('benz','mercedes'),('merc','mercedes'),('amg','mercedes'),('mb','mercedes'),
    ('beemer','bmw'),('beamer','bmw'),('bimmer','bmw'),('bmw i','bmw'),
    ('range rover','land rover'),('landrover','land rover'),('rolls','rolls royce'),('rr','rolls royce'),
    ('lambo','lamborghini'),('jag','jaguar'),('caddy','cadillac'),('alfa','alfa romeo'),('aston','aston martin'),('vette','chevrolet'),
    ('hyundia','hyundai'),('hundai','hyundai'),('hiundai','hyundai'),('porche','porsche'),('infinity','infiniti'),('izuzu','isuzu'),
    ('toyta','toyota'),('toyoda','toyota'),('nisan','nissan'),('masda','mazda'),('mitsu','mitsubishi'),('mitsubichi','mitsubishi'),('subie','subaru'),
    ('mini cooper','mini'),('ds automobiles','ds'),('citroën','citroen'),('byd auto','byd'),('build your dreams','byd'),
    ('kia motors','kia'),('great wall motors','great wall'),('great wall motor','gwm'),('ora','gwm'),('tank','gwm'),('wey','gwm'),
    ('ssang yong','ssangyong'),('kg mobility','kgm'),('ssangyong','kgm'),('bestune','faw'),('besturn','faw'),('nammi','dongfeng'),('dfm','dongfeng'),
    ('aion','gac'),('saic','mg'),('morris garages','mg'),('dodge ram','ram'),('xiaopeng','xpeng'),('vin fast','vinfast'),('i car','icar'),('leap motor','leapmotor'),
    ('beijing','baic'),('radar','riddara'),('olds','oldsmobile'),('sprinter','mercedes'),('scion','toyota')
  ), hit as (
    select k.mk,
           min(case when q = '' then 0
                    when k.mk like q || '%' or replace(k.mk,' ','') like qs || '%' then 0
                    when k.mk like raw || '%' then 0
                    when (' ' || k.mk) like '% ' || q || '%' then 2
                    when al.a is not null then 1 end) as rk
    from k
    left join al on al.mk = k.mk and length(rs) >= 2
                and (public.ride_norm(al.a) like raw || '%' or replace(public.ride_norm(al.a),' ','') like rs || '%')
    where k.mk <> ''
      and (q = '' or k.mk like q || '%' or replace(k.mk,' ','') like qs || '%' or k.mk like raw || '%'
           or (' ' || k.mk) like '% ' || q || '%' or al.a is not null)
    group by k.mk
  ), fz as (
    select k.mk, 3 as rk from k
    where length(rs) >= 4 and not exists (select 1 from hit) and extensions.similarity(k.mk, raw) >= 0.35
  ), al2 as (select * from hit union all select * from fz)
  select (case x.mk
            when 'bmw' then 'BMW' when 'byd' then 'BYD' when 'gmc' then 'GMC' when 'mg' then 'MG'
            when 'jac' then 'JAC' when 'jmc' then 'JMC' when 'dfsk' then 'DFSK' when 'gwm' then 'GWM'
            when 'mini' then 'MINI' when 'seat' then 'SEAT' when 'ram' then 'RAM' when 'ds' then 'DS'
            when 'gac' then 'GAC' when 'baic' then 'BAIC' when 'faw' then 'FAW' when 'nio' then 'NIO'
            when 'kgm' then 'KGM' when 'ineos' then 'INEOS' when 'vinfast' then 'VinFast' when 'icar' then 'iCAR' when 'xpeng' then 'XPENG'
            when 'mercedes' then 'Mercedes-Benz' when 'rolls royce' then 'Rolls-Royce'
            when 'ssangyong' then 'SsangYong' when 'mclaren' then 'McLaren'
            else initcap(x.mk) end)::text as make,
         x.mk::text as make_norm
  from al2 x
  order by x.rk, x.mk
  limit lim;
end
$function$;

create or replace function public.ride_car_model_search(p_make text, p_q text default ''::text, p_year integer default null::integer, p_limit integer default 40)
 returns table(model text, model_norm text)
 language plpgsql
 stable security definer
 set search_path to ''
as $function$
declare
  mk  text := public.ride_norm_make(left(coalesce(p_make,''), 40));
  q   text := public.ride_norm(translate(left(coalesce(p_q,''), 40),'ŠšŽžČčŘřŁł','SsZzCcRrLl'));
  qs  text := replace(public.ride_norm(translate(left(coalesce(p_q,''), 40),'ŠšŽžČčŘřŁł','SsZzCcRrLl')), ' ', '');
  yr  integer := case when p_year between 1980 and 2100 then p_year else null end;
  lim integer := least(greatest(coalesce(p_limit, 40), 1), 300);
begin
  if auth.uid() is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  if mk = '' then return; end if;
  return query
  select (case when g.disp ~ '[A-Z]' then g.disp else (select string_agg(
            case when t ~ '^[a-z]{1,2}-[a-z]{1,2}$' then upper(t)
                 when t in ('rio','fit','uno','gol','fox','ion','ray','air','joy') then initcap(t)
                 when t ~ '^[a-z]+$' then (case when length(t) <= 3 then upper(t) else initcap(t) end)
                 when t ~ '^[0-9][a-z]{4,}$' then left(t,1) || initcap(substr(t,2))
                 when t ~ '[0-9]'    then upper(substring(t from '^[a-z]*')) || substring(t from '^[a-z]*(.*)$')
                 else (case when length(t) <= 3 then upper(t) else initcap(t) end) end,
            ' ' order by ord)
          from regexp_split_to_table(g.disp, ' ') with ordinality as s(t, ord)) end)::text as model,
         g.mn::text as model_norm
  from (
    -- one row per car: "crv" and "cr-v" are the same model, so keep the best-written one
    select distinct on (replace(c.model_norm,' ','')) c.model_norm as mn, c.model as disp
    from public.ride_vehicle_catalog c
    where public.ride_norm_make(c.make_norm) = mk
      and (yr is null or yr between c.year_from and c.year_to)
      and c.model_norm <> ''
      and (q = ''
           or replace(c.model_norm, ' ', '') like qs || '%'
           or (' ' || c.model_norm) like '% ' || q || '%'
           -- typed with the trim ("RX 350 F Sport", "GLC300"): offer the base model
           or q like c.model_norm || ' %'
           or (length(replace(c.model_norm,' ','')) >= 3 and qs like replace(c.model_norm,' ','') || '%'))
    order by replace(c.model_norm,' ',''), (c.model_norm in ('4 runner','hi ace')), (c.model ~ '[A-Z]') desc, length(c.model_norm) desc, c.model
  ) g
  order by (case when q = '' or replace(g.mn, ' ', '') like qs || '%' then 0 when (' ' || g.mn) like '% ' || q || '%' then 1 else 2 end),
           (case when q = '' then 0 else length(g.mn) end), g.mn
  limit lim;
end
$function$;

-- Compact data: Make~L if luxury brand~Model,years,kind;...   years 9500 = 1995 to 2000, 24 = 2024 onward. kind: s sedan, c car, u small SUV, L 3-row SUV, m/v van, p pickup, 2 or 4 = that many seats, 4u four-seat SUV.
with lines as (select l from regexp_split_to_table($d$Acura~L~ADX,25,u;Integra,85,c;NSX,8722,2;RL,8712,s;RLX,1420,s;RSX,0206,4;TL,8714,s;ZDX,1025,u
Alfa Romeo~L~4C,1320,2;4C Spider,1520,2;Giulietta,1020,c;Junior,24,u;MiTo,0818,c
Aston Martin~L~DB12,23,4;DB9,0416,4;DB9 GT,1616,4;DBS Superleggera,1921,4;Rapide,1020,4;Rapide S,1417,4;V12 Vantage,1118,2;V8 Vantage,8118,2;Valhalla,25,2;Vanquish,01,2;Vanquish S,0518,2
Audi~L~A3 Sportback e-tron,1618,c;A4 Allroad,09,s;A6 Allroad,00,s;A6 e-tron,24,s;A8 L,21,s;allroad,0116,s;e-tron S Sportback,2223,u;e-tron Sportback,2023,u;Q4 Sportback e-tron,22,u;Q6,22,L;Q8 e-tron Sportback,23,u;RS 6 Avant,21,s;RS e-tron GT,21,s;RS4,00,s;S e-tron GT,25,s;S6 e-tron,24,s;S8,96,s;SQ6,25,u;SQ6 e-tron,24,u;SQ8 e-tron,24,u;TT RS,1322,4;TTS,0923,4
Avatr~~06,25,s;07,24,u;11,22,u;12,23,s
BAIC~~BJ30,15,u;BJ40,14,u;BJ60,22,u;BJ80,1625,u;EU5,18,s;X25,15,u;X35,16,u;X55,16,u;X7,20,u
Bentley~L~Arnage,9809,s;Azure,9510,4;Continental GTC,06,4
BMW~L~228,26,s;230i,17,4;3 Series GT,1320,s;340i,1619,s;435i,1416,4;440i,1720,4;5 Series GT,1017,s;535xi,0810,s;550e,24,s;740Li,10,s;745Le,2222,s;750e,23,s;750Li,00,s;760Li,0315,s;840i,20,s;ActiveHybrid 3,1415,s;ActiveHybrid 5,1218,s;ActiveHybrid 7,1415,s;Alpina B7,0722,s;Alpina B8,2225,s;iX2,24,u;M235,20,s;X1 M35i,24,u;X3 M50,25,u;X5 M60i,24,u;X6 M60i,24,u
Bugatti~L~Chiron,1624,2;Divo,1921,2;Mistral,25,2;Tourbillon,26,2;Veyron,0517,2
Buick~~Encore GX,20,u;Rainier,0407,u;Regal Sportback,1820,s;Regal TourX,1820,s;Rendezvous,0107,L;Terraza,0507,m
BYD~~King,23,s;Shark,24,p;Yuan Pro,21,u
Cadillac~L~ATS-V,1619,s;CT6-V,1920,s;DTS,0611,s;ELR,1416,4;Escalade EXT,0213,p;Escalade Hybrid,0913,L;Escalade IQ,25,L;Escalade IQL,26,L;Optiq,25,u;SRX,0416,u;STS,0511,s;Vistiq,26,L;XLR,0309,2
Changan~~CS55,17,u;CS75,14,u;CS95,17,L;Lumin,22,4
Chery~~E5,24,u;iCar 03,24,u;Tiggo 9 PHEV,24,L
Chevrolet~~Avalanche,0213,p;Blazer EV,24,u;Bolt EV,1723,c;Captiva EV,24,u;Captiva PHEV,24,u;Captiva Sport,0815,u;Captiva XL,24,L;Corvette,80,2;Cruze Limited,1616,s;Epica,0414,s;Equinox EV,24,u;FRR,80,p;HHR,0611,c;Impala Limited,1416,s;Malibu Limited,1616,s;Monte Carlo,8107,4;Silverado EV,24,p;Spark EUV,24,u;Spark EV,1416,c;SS,1417,s;SSR,0306,2;Suburban 1500,9214,L;Traverse Limited,24,L;Uplander,0509,m;Volt,1119,s
Chrysler~~300C,05,s;Grand Voyager,0016,m;Pacifica Hybrid,17,m
Citroen~~Basalt,24,u;C5,01,s;C8,0214,m
Cupra~~Tavascan,24,u;Terramar,24,u
Dacia~~Bigster,25,u;Lodgy,1222,m
Deepal~~E07,24,u;L07,22,s;S05,24,u;S07,23,u;SL03,22,s
Dodge~~Charger Daytona,24,4;Dakota,8712,p;Hornet,23,u;Magnum,0508,s
Dongfeng~~007,24,s;008,24,L;Box,24,c;Huge,22,u;Mage,23,u;Nammi 06,24,u;Rich 6,18,p;Vigo,25,u
DS~~3 Crossback,18,u;5,1518,s;9,20,s
Exeed~~LX,19,u;RX,23,u;TX,19,u;TXL,19,u;VX,20,L
FAW~~Bestune B70,20,s;Bestune T55,21,u;Bestune T77,18,u;Bestune T90,23,u;Bestune T99,19,u;Besturn X40,17,u;Besturn X80,13,L
Ferrari~L~12Cilindri,24,2;296,22,2;296 GTS,22,2;430 Scuderia,0709,2;458 Italia,1017,2;488 GTB,1619,2;488 Spider,1619,2;599,0612,2;612 Scaglietti,0411,4;812,1724,2;849 Testarossa,26,2;Amalfi,26,4;California T,1018,4;Daytona SP3,2325,2;F12 Berlinetta,1017,2;F430,0409,2;F8,2023,2;FF,1016,4;GTC4Lusso,1620,4;LaFerrari,1017,2;Portofino M,2023,4;SF90,2125,2
Fiat~~124 Spider,1620,2;500 Abarth,1219,4;500c,1419,4;500e,13,4;600,23,u;600e,23,u;Freemont,1116,L;Grande Panda,24,c;Titano,23,p
Fisker~~Karma,11,4;Ocean,2324,u
Ford~~C-MAX Energi,1317,c;C-MAX Hybrid,1318,c;Crown Victoria,8011,s;E-150,8014,v;E-250,8014,v;Escape Plug-in Hybrid,21,u;Expedition EL,0717,L;Explorer Hybrid,20,L;Explorer Sport Trac,0110,p;F-150 Lightning,2225,p;F-250,80,p;F-350,80,p;F-450,99,p;Five Hundred,0507,s;Focus RS,1618,c;Focus ST,1318,c;Freestar,0407,m;Freestyle,0507,L;Fusion Energi,1319,s;Fusion Plug-in Hybrid,2020,s;GT,0422,2;Kuga PHEV,20,u;Taurus X,0809,L
Freightliner~~Sprinter,0221,v
GAC~~Aion S,19,s;Aion UT,25,c;Aion V,20,u;Aion Y,21,u;Empow,21,s;Emzoom,22,u;GN8,18,m;M8,22,m
Geely~~EX2,24,c
Genesis~L~Electrified G80,22,s;Electrified GV70,24,u;G70 Shooting Brake,21,s
GMC~~Acadia Limited,1717,L;Envoy XL,0206,L;Hummer EV Pickup,22,p;Hummer EV SUV,23,u;Sierra 1500,88,p;Sierra 2500,99,p;Sierra 3500,01,p;Sierra EV,24,p;Yukon XL 1500,0014,L
GWM~~Haval H6,11,u;Haval H9,14,L;Haval Jolion,20,u;Ora 03,21,c;Ora 5,25,u
Honda~~Accord Hybrid,14,s;BR-V,15,L;Civic Hybrid,03,s;Civic Si,86,s;CR-V Hybrid,20,u;CR-Z,1016,4;Crosstour,1015,s;HR-V Hybrid,21,u;Prelude,80,4;Prologue,24,u;S2000,9909,2
Hongqi~L~HS5,19,u;HS7,19,u
Hummer~~H1,9106,4;H3T,0910,p
Hyundai~~Creta Grand,21,L;Elantra GT,1520,c;Elantra Hybrid,21,s;Entourage,0614,m;Equus,0916,s;Genesis,0916,s;Genesis Coupe,1016,4;Grand Metro,15,s;HB20S,13,s;HB20X,1322,c;Ioniq 5 N,23,u;Ioniq 6 N,25,s;Ioniq 9,25,L;Ioniq Hybrid,1723,c;Ioniq Plug-in Hybrid,1822,c;Kona Hybrid,19,u;Kona N,2123,u;Palisade Hybrid,25,L;Santa Cruz,22,p;Santa Fe Plug-in Hybrid,22,u;Santa Fe Sport,1318,u;Santa Fe XL,19,L;Sonata Hybrid,11,s;Sonata Plug-in Hybrid,1619,s;Stargazer,22,m;Tiburon,9708,4;Tucson Plug-in Hybrid,22,u;Veloster N,1922,4;Veracruz,0713,L;XG300,0101,s
iCAR~~03,24,u;V23,24,u
INEOS~~Quartermaster,23,p
Infiniti~L~EX37,13,u;FX45,0308,u;FX50,0913,u;G37 Sedan,0913,s;JX35,1313,L;M35h,1213,s;M45,0310,s;M56,1113,s;Q40,1516,s;Q45,9007,s;Q70L,1522,s;QX56,0313,L;QX65,27,u
Isuzu~~Ascender,0308,L;i-290,0708,p;i-370,0708,p
Jaecoo~~J5,25,u;J6,24,u;J7,23,u;J8,23,L
Jaguar~L~S-Type,9908,s;X-Type,0109,s;XK,9615,4
Jeep~~Cherokee Hybrid,26,u;Compass 4xe,20,u;Grand Cherokee SRT,0621,u;Grand Cherokee Trackhawk,1821,u;Grand Wagoneer L,23,L;Recon,24,u;Renegade 4xe,20,u;Wagoneer S,24,u;Wrangler 4xe,21,u;Wrangler Unlimited 4xe,2123,u
Karma~L~GS 6,21,4;Gyesera,24,4;Revero,16,4;Revero GT,20,4
KGM~~Actyon,24,u;Korando,11,u;Musso,18,p;Rexton,01,L;Tivoli,15,u;Torres,22,u;Torres EVX,23,u
Kia~~Amanti,0409,s;Borrego,0811,L;Carnival Hybrid,25,v;EV4,25,s;Forte Koup,1517,4;Niro Plug-in Hybrid,18,u;Optima Hybrid,1520,s;Optima Plug-in Hybrid,1720,s;Sorento Hybrid,21,L;Sorento Plug-in Hybrid,22,L;Spectra,0009,s;Sportage Plug-in Hybrid,23,u;Tasman,25,p
Lamborghini~L~Gallardo,0314,2;Murcielago,0110,2;Revuelto,23,2;Temerario,25,2;Urus SE,24,u
Land Rover~L~Defender Octa,24,u;LR2,0815,u
Leapmotor~~B01,25,s;B05,25,c;B10,24,u;C01,22,s;C10,23,u;C11,20,u;C16,24,L;T03,20,c
Lexus~L~CT 200h,1122,c;ES 250,2124,s;ES 500e,26,s;GS 300,9320,s;GS 350,0720,s;GS 450h,0718,s;HS 250h,1012,s;IS 200t,1617,s;IS 500,2225,s;IS F,0814,s;LC 500,18,4;LC 500h,18,4;LFA,1113,2;LS 460,0717,s;LS 600h,0816,s;NX 200t,1517,u;NX 250,22,u;NX 300,1821,u;NX 300h,1521,u;NX 350,22,u;NX 450h+,22,u;RC 200t,1617,4;RC 300,1624,4;RC 350,1524,4;RX 350,07,u;RX 350h,23,u;RX 350L,1822,L;RX 450h,10,u;RX 500h,23,u;UX 200,1922,u;UX 300h,25,u
Lincoln~L~Blackwood,0203,p;Corsair Grand Touring,21,u;LS,0006,s;Mark LT,0608,p;Nautilus Hybrid,24,u;Zephyr,0606,s
Lotus~L~Emeya,24,s;Esprit,8009,2
Mahindra~~Pik Up,06,p;Thar Roxx,24,u;XUV 3XO,24,u;XUV400,23,u
Maserati~L~Coupe,0206,4;GranSport,0406,4;MCPura,25,2;Spyder,8106,2
Maybach~L~57,0312,4;62,0312,4;EQS SUV,23,4u;SL 680,25,2
Mazda~~5,0515,m;B-Series,8010,p;CX-50 Hybrid,25,u;CX-7,0612,u;Mazda5,0515,m;MX-5 Miata,92,2;MX-5 Miata RF,17,2;MX-5 RF,17,2
McLaren~L~540C,0921,2;570GT,0921,2;600LT,1721,2;650S,0921,2;675LT,0921,2;720S,1723,2;750S,23,2;765LT,2022,2;Artura,22,2;GTS,24,2;MP4-12C,0921,2;P1,0921,2;Senna,1721,2
Mercedes-Benz~L~A35,18,c;A45,13,c;AMG GT 4-Door,18,s;C350,0518,s;C400,13,s;CL,9214,4;CLA 350,25,s;CLA35,19,s;CLA45,13,s;CLE,24,4;CLS450,1823,s;CLS500,0417,s;CLS550,0618,s;E450,18,s;E500,9316,s;E53,18,s;E550,0616,s;E63,0623,s;EQB 250,22,u;EQB 300,21,u;EQE 350,22,s;EQE SUV,22,u;EQS 450,22,s;EQS 580,21,s;EQS SUV,22,L;G550,08,u;G580,24,u;GL450,0616,L;GL500,0615,L;GL550,0816,L;GLA250,14,u;GLA45,14,u;GLB200,19,u;GLB250,19,u;GLB35,19,u;GLC Coupe,16,u;GLC43,16,u;GLC63,17,u;GLE Coupe,15,u;GLE350,15,u;GLE400,15,u;GLE450,16,u;GLE53,18,u;GLE63,15,u;GLK,0815,u;GLK250,1015,u;GLK350,0815,u;GLS450,16,L;GLS580,19,L;GLS63,16,L;Maybach GLS,20,4u;Maybach S-Class,15,s;ML350,0215,u;R-Class,0517,L;S450,05,s;S550,0517,s;S560,1720,s;S580,20,s;S600,9317,s;S63,06,s;SL,80,2;SLC,1620,2;SLK,9616,2;SLR McLaren,0310,2;SLS AMG,1015,2;X-Class,1720,p
Mercury~~Monterey,0407,m
MG~~GS,1519,u;HS Hybrid,24,u;S5 EV,24,u
MINI~~Aceman,24,u;Convertible,04,4;Cooper 5 Door,14,c;Cooper Convertible,04,4;Countryman C,24,u;Countryman JCW,13,u;Coupe,1115,2;Hardtop,02,4;Hardtop 2 Door,1525,4;Hardtop 4 Door,1524,c;Roadster,1215,2
Mitsubishi~~Destinator,25,L;Diamante,9005,s;Eclipse Spyder,9612,4;Endeavor,0411,u;Lancer Evolution,9216,s;Lancer Sportback,0417,c;Outlander PHEV,13,L;Raider,9310,p;RVR,91,u
NIO~~EC6,20,u;EC7,23,u;EL6,23,u;EL7,23,u;EL8,23,L;ES6,19,u;ES7,22,u;ES8,18,L;ET5,22,s;ET7,22,s;ET9,25,s
Nissan~~350Z,0309,2;370Z,0922,2;400Z,2222,2;GT-R,0825,4;Magnite,20,u;Murano CrossCabriolet,1114,4;NP300,08,p;NP300 Frontier,08,p;NV1500,1221,v;NV2500,1221,v;Rogue Hybrid,1719,u;Rogue Select,1415,u;Titan XD,1624,p;Tsuru,9217,s;X-Trail e-Power,22,u;Z,22,2
Omoda~~7,25,u;C9,23,u
Opel~~Frontera,24,u
Peugeot~~207 Compact,0816,c;405,8497,s;505,8092,s;e-3008,23,u;e-308,23,c;e-5008,24,L;RCZ,0915,4
Plymouth~~Acclaim,8195,s;Breeze,9600,s;Grand Voyager,8700,m;Horizon,8090,c;Laser,9094,4;Neon,9401,s;Prowler,9701,2;Reliant,8189,s;Sundance,8794,c;Voyager,8100,m
Polestar~~1,1921,4;5,24,4
Pontiac~~G3,0810,c;G5,0710,4;GTO,0406,4;Matiz,9815,c;Montana SV6,0509,m;Solstice,0610,2
Porsche~L~718 Boxster,1725,2;718 Cayman,1725,2;718 Spyder,2025,2;911 GT3,99,2;911 Turbo,80,4;918 Spyder,1315,2;Cayenne Electric,26,u;Cayenne GTS,08,u;Cayenne S,03,u;Cayenne Turbo GT,21,4u;Macan GTS,16,u;Macan S,14,u;Macan Turbo,14,u;Panamera 4S,10,4;Panamera Turbo,10,4
RAM~~1000,18,p;1500 Classic,1924,p;1500 REV,25,p;1500 RHO,25,p;1500 TRX,21,p;3500,10,p;4500,11,p;5500,11,p;700,14,p;C/V Tradesman,1215,v;ProMaster 1500,14,v;ProMaster 2500,14,v;ProMaster EV,24,v;Rampage,23,p
Renault~~Arkana E-Tech,21,u;Boreal,25,u;Captur E-Tech,20,u;Clio E-Tech,20,c;Duster E-Tech,24,u;Kadjar,1522,u;Megane RS,0423,c;Scenic E-Tech,24,u;Talisman,1522,s
Riddara~~RD6,22,p
Rivian~~R2,26,u
Saab~~9-2X,0509,s;9-4X,1112,u
Saturn~~Astra,0809,c
Scion~~iQ,1215,4
Seres~~3,19,u;5,19,u;7,22,L
Smart~~5,24,u
SsangYong~~Kyron,0514,L;Rexton Sports,18,p;Torres EVX,23,u
Subaru~~Baja,0306,4;Forester Hybrid,25,u;Forester XT,0418,u;Impreza WRX,0214,s;Trailseeker,26,u;Uncharted,26,u;XV Crosstrek,1215,u
Suzuki~~Aerio,0207,s;e Vitara,25,u;Equator,0912,p;Forenza,0408,s;Kizashi,0915,s;Reno,0508,c;SX4,0614,c;Verona,0408,s
Tesla~L~Roadster,0812,2
Toyota~~Avalon Hybrid,1322,s;bZ,25,u;bZ Woodland,26,u;Camry Hybrid,07,s;Camry Solara,9909,4;Celica,8006,4;Corolla Cross Hybrid,21,u;Corolla Hatchback,19,c;Corolla Hybrid,19,s;Corolla iM,1718,c;FJ Cruiser,0722,u;GR Corolla,22,c;GR Supra,19,2;Grand Highlander Hybrid,24,L;Land Cruiser 200,0721,L;Land Cruiser 250,23,L;Land Cruiser 300,21,L;Land Cruiser 70,84,u;Land Cruiser 76,84,u;Land Cruiser 79,84,p;MR2,8407,2;Prado TX,09,L;Prado TXL,09,L;Prado VX,09,L;Prado VXL,09,L;Prius C,1220,c;Prius Plug-in Hybrid,1215,c;Prius Prime,17,s;Prius V,1217,s;RAV4 Hybrid,16,u;RAV4 Prime,2124,u;Solara,9908,4;Tundra Hybrid,22,p;Venza Hybrid,2124,u;Yaris Hatchback,2020,c;Yaris iA,1719,s
VinFast~~Limo Green,25,L;LUX A2.0,1922,s;LUX SA2.0,1922,L;VF 5,23,u;VF 6,24,u;VF 7,24,u;VF 8,22,u;VF 9,22,L;VF e34,21,u
Volkswagen~~Amarok,10,p;CC,0917,s;Eos,0616,4;Golf Alltrack,1719,s;Golf SportWagen,1519,s;GTI,83,c;Jetta Hybrid,1316,s;Jetta SportWagen,0914,s;New Beetle,9811,4;Phaeton,0216,s;Rabbit,8009,c;Routan,0914,m;Tera,25,u;Tiguan Limited,1718,u
Volvo~L~C40 Recharge,2124,u;C70,9713,4;EC40,24,u;ES90,25,s;EX40,24,u;EX60,26,u;S60 Cross Country,1518,s;V50,0412,s;V70,9716,s;XC40 Recharge,2024,u;XC70,0016,s
Voyah~~Courage,24,u;Dreamer,22,m;Free,21,u;Passion,23,s;Taishan,25,L
Xpeng~~Mona M03,24,s;X9,24,m
Zeekr~~007,23,s;009,22,m;7X,24,u$d$, E'\n') l),
items as (select split_part(l,'~',1) mk, split_part(l,'~',2)='L' lx, i from lines, regexp_split_to_table(split_part(l,'~',3),';') i),
p as (select mk, lx, split_part(i,',',1) mo, split_part(i,',',2) y, split_part(i,',',3) k from items),
src as (
  select public.ride_norm_make(mk) make_norm, public.ride_norm(mo) model_norm, mk make, mo model,
    (case when left(y,2)::int>=80 then 1900 else 2000 end)+left(y,2)::int year_from,
    case when length(y)=4 then (case when right(y,2)::int>=80 then 1900 else 2000 end)+right(y,2)::int else 2035 end year_to,
    case k when '2' then 2 when '4' then 4 when '4u' then 4 when 'L' then 7 when 'm' then 7 when 'v' then 8 else 5 end seats,
    case k when 's' then 'sedan' when 'u' then 'suv' when '4u' then 'suv' when 'L' then 'suv' when 'm' then 'van' when 'v' then 'van' else 'car' end body,
    case k when 'u' then 'small_suv' when '4u' then 'small_suv' when 'L' then 'large_suv' when 'm' then 'van' when 'v' then 'van' else 'comfort' end class,
    lx luxury, 'both' market
  from p
), ins as (
  insert into public.ride_vehicle_catalog (make_norm,model_norm,make,model,year_from,year_to,seats,body,class,luxury,market,source)
  select s.make_norm,s.model_norm,s.make,s.model,s.year_from::smallint,s.year_to::smallint,s.seats::smallint,s.body,s.class,s.luxury,s.market,'seed'
  from src s
  where not exists (select 1 from public.ride_vehicle_catalog c
                    where public.ride_norm_make(c.make_norm)=s.make_norm and replace(c.model_norm,' ','')=replace(s.model_norm,' ',''))
  returning id
)
insert into public.ride_catalog_seed_ledger (batch,catalog_id) select '20261222_car1', id from ins;

do $$ declare n int; a int; mk int; x text; begin
  select count(*) into n from public.ride_vehicle_catalog;
  select count(*) into a from public.ride_catalog_seed_ledger where batch='20261222_car1';
  if n <> 2783 or a <> 755 then raise exception 'car1 counts: total % added %', n, a; end if;
  perform set_config('request.jwt.claims','{"sub":"7e570001-0000-4000-8000-000000000003","role":"authenticated"}',true);
  select count(*) into mk from public.ride_car_make_search('',300);
  if mk <> 128 then raise exception 'car1 makes listed: %', mk; end if;
  foreach x in array array['Tesla','Chevrolet','Mazda','Toyota','Plymouth','VinFast','NIO','Jaecoo','Bugatti'] loop
    if not exists (select 1 from public.ride_car_make_search(x,12) m where m.make = x) then raise exception 'car1 make missing: %', x; end if;
  end loop;
  if (select m.make from public.ride_car_make_search('chevy',1) m) <> 'Chevrolet' or (select m.make from public.ride_car_make_search('benz',1) m) <> 'Mercedes-Benz' then raise exception 'car1 nicknames'; end if;
  if not exists (select 1 from public.ride_car_model_search('Tesla','model y',2024,40)) or not exists (select 1 from public.ride_car_model_search('Chevrolet','tahoe',2022,40))
     or not exists (select 1 from public.ride_car_model_search('Mazda','cx-5',2022,40)) or not exists (select 1 from public.ride_car_model_search('Toyota','4runner',2022,40)) then raise exception 'car1 models'; end if;
  if has_function_privilege('anon','public.ride_car_make_search(text,integer)','execute') or has_function_privilege('anon','public.ride_car_model_search(text,text,integer,integer)','execute') then raise exception 'car1 grants'; end if;
  perform set_config('request.jwt.claims','',true);
end $$;
commit;
select count(*) as total_models, count(distinct public.ride_norm_make(make_norm)) as makes from public.ride_vehicle_catalog;
