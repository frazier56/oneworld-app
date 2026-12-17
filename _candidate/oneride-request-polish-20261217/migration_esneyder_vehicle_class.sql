-- NOT APPLIED. Data fix for item 8 (Esneyder shows "Regular").
-- Row f319a52c-6e97-41da-984a-564cee2c31ed: model typed "Runner", both class columns null.
-- Lee said small SUV. The catalog lists the 4Runner as large SUV: Lee to confirm which.
update public.ride_vehicles
   set model = '4Runner',
       confirmed_class = 'small_suv',
       updated_at = now()
 where id = 'f319a52c-6e97-41da-984a-564cee2c31ed'
   and owner_id = '22f15c21-2d4d-4d54-bea4-dfe546b22e7e'
   and confirmed_class is null;
