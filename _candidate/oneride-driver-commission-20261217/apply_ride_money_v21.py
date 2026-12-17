#!/usr/bin/env python3
"""ride-money v20 -> v21 (driver commission). Usage: apply_ride_money_v21.py <v20 index.ts> <out index.ts>.
Source = Supabase get_edge_function ride-money at version 20. Each replacement must match exactly once."""
import sys
t = open(sys.argv[1], encoding='utf-8').read()
def sub(a, b):
    global t
    assert t.count(a) == 1, (a[:60], t.count(a)); t = t.replace(a, b)
sub('const RATE = 0.20;', '/** v21: 20 percent is only the fallback (old rows with no fee_rate, or a failed rate read). The real rate comes from the database: oneride_ride_fee_rate. */\nconst RATE_FALLBACK = 0.20;')
sub('payout_status, started_at, completed_at";', 'payout_status, started_at, completed_at, fee_rate";')
sub('const split = (minor: number) => { const fee = Math.round(minor * RATE); return { fee, driver: minor - fee }; };',
    'const split = (minor: number, rate: number = RATE_FALLBACK) => { const fee = Math.round(minor * rate); return { fee, driver: minor - fee }; };')
sub('  const { fee, driver } = split(pi.amount_received);\n',
    '  const { data: rateData, error: rateErr } = await ctx.svc.rpc("oneride_ride_fee_rate", { p_ride: ride.id });\n'
    '  if (rateErr) console.error(`[ride-money] fee rate read failed on ${ride.id}, using the fallback (completion re-sets it):`, rateErr.message);\n'
    '  const rate = !rateErr && typeof rateData === "number" && rateData > 0 && rateData < 1 ? rateData : RATE_FALLBACK;\n'
    '  const { fee, driver } = split(pi.amount_received, rate);\n')
sub('paid_amount: pi.amount_received / 100, platform_fee: fee / 100, driver_amount: driver / 100, updated_at: nowIso,',
    'paid_amount: pi.amount_received / 100, platform_fee: fee / 100, driver_amount: driver / 100, fee_rate: rate, updated_at: nowIso,')
sub('const { driver: driverPresented } = split(pi.amount_received);',
    'const { driver: driverPresented } = split(pi.amount_received, ride.fee_rate != null ? Number(ride.fee_rate) : RATE_FALLBACK);')
open(sys.argv[2], 'w', encoding='utf-8').write(t)
print('ok')
