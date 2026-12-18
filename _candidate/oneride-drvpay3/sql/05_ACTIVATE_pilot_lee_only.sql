-- NOT part of the migration suite. Run ONLY after: Max PASS on the suite, Lee's go, and the Wompi payout account is funded.
-- Opens the pesos ride rail for Lee's own account ONLY (frazierlee@gmail.com). Add a second test rider by appending an id to allow_rider_ids.
-- The public is not affected. To stop: update public.ride_money_rollout set test_rail_on = false (unpaid pilot bookings return to direct automatically).
update public.ride_money_rollout
   set test_rail_on = true,
       allow_rider_ids = array['eeb6bced-c34b-4c73-8e3a-bd0498fe1b6c'::uuid],
       note = 'Pilot ON for Lee only. Public stays driver-direct for pesos until Wompi''s written yes and a Colombian transport-lawyer review.',
       updated_at = now()
 where id;
