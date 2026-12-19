-- NOT APPLIED. Same job as DIRECTPAY5; limit is now a per-call budget for each stage (new discoveries, intake attempts, refund links).
select cron.schedule('oneride_late_recovery','*/5 * * * *', $$select public.oneride_late_recovery(25,6)$$);
