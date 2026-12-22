create temp table _r(n serial, t text, ok boolean, got text);
do $$ declare r record; g text; begin
 perform set_config('t.uid','00000000-0000-0000-0000-000000000001',true);
 perform set_config('request.jwt.claims','{"sub":"00000000-0000-0000-0000-000000000001","role":"authenticated"}',true);
 for r in select * from (values ('Chevy','Chevrolet'),('chev','Chevrolet'),('VW','Volkswagen'),('Mercedes','Mercedes-Benz'),('Mercedes B','Mercedes-Benz'),('Mercedes-Benz','Mercedes-Benz'),('Benz','Mercedes-Benz'),('Beemer','BMW'),('bimmer','BMW'),('Citroën','Citroen'),('Škoda','Skoda'),('Range Rover','Land Rover'),('Tesla','Tesla'),('Chevrolet','Chevrolet'),('Mazda','Mazda'),('Toyota','Toyota'),('Toyta','Toyota'),('Hundai','Hyundai'),('Suzki','Suzuki'),('Plymouth','Plymouth'),('VinFast','VinFast'),('vin f','VinFast'),('NIO','NIO'),('Jaecoo','Jaecoo'),('Bugatti','Bugatti'),('Deepal','Deepal'),('Dongfeng','Dongfeng'),('KG Mobility','KGM'),('Audi','Audi'),('Renolt','Renault'),('Jundai','Hyundai')) v(q,want) loop
  select string_agg(make,',') into g from public.ride_car_make_search(r.q,300);
  insert into _r(t,ok,got) values('make '||r.q||' -> '||r.want, split_part(coalesce(g,''),',',1)=r.want, g);
 end loop;
 for r in select * from (values ('Tesla','Model Y',2024,'Model Y'),('Chevrolet','Tahoe',2022,'Tahoe'),('Mazda','CX-5',2023,'CX-5'),('Toyota','4Runner',2022,'4Runner'),('Toyota','rav',2022,'RAV4'),('Lexus','RX 350',2021,'RX 350'),('Mercedes-Benz','GLC300 4matic',2022,'GLC300'),('Honda','crv',2022,'CR-V'),('Volkswagen','amarok',2022,'Amarok'),('Plymouth','neon',2000,'Neon'),('Bugatti','chiron',2020,'Chiron'),('Jaecoo','J7',2025,'J7'),('Toyota','Corolla LE',2020,'Corolla'),('BMW','330i xDrive',2021,'330i')) v(mk,q,y,want) loop
  select string_agg(model,',') into g from public.ride_car_model_search(r.mk,r.q,r.y,300);
  insert into _r(t,ok,got) values('model '||r.mk||' '||r.q||' '||r.y, position(','||r.want||',' in ','||coalesce(g,'')||',')>0, left(g,120));
 end loop;
 select string_agg(make,',') into g from public.ride_car_make_search('Zotye',300); insert into _r(t,ok,got) values('make Zotye stays not listed', g is null, g);
 select string_agg(model,',') into g from public.ride_car_model_search('Plymouth','',2020,300); insert into _r(t,ok,got) values('Plymouth 2020 has no models', g is null, g);
 select count(*)::text into g from public.ride_car_make_search('',300); insert into _r(t,ok,got) select 'empty box lists every make', g::int=count(distinct public.ride_norm_make(make_norm)), g from public.ride_vehicle_catalog;
 select count(*)::text into g from public.ride_car_model_search('BMW','',2016,300); insert into _r(t,ok,got) values('BMW list goes past 60', g::int>60, g);
 insert into _r(t,ok,got) select 'every make has at least one model', count(*)=0, string_agg(make,',') from public.ride_car_make_search('',300) m where not exists(select 1 from public.ride_car_model_search(m.make,'',null,1));
 perform set_config('t.uid','',true); perform set_config('request.jwt.claims','',true);
 begin perform public.ride_car_make_search('t'); insert into _r(t,ok) values('signed out refused',false); exception when sqlstate '28000' then insert into _r(t,ok) values('signed out refused',true); end;
end $$;
