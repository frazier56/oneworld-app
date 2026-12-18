// DRVPAY3: the one place the edge functions ask "may a NEW ride payment be started on this rail right now?".
// The answer comes from the database (public.ride_rail_allowed), fresh on every call, owned by the server. It fails CLOSED:
// any error, malformed answer or unknown code means "no". It is called ONLY at the moment a payment is started
// (ride-money: checkout, pay_saved; wompi-pay: purpose oneride, action create). Reconciliation (confirm, payout, refund, sweep, webhook, status)
// never calls it, so a payment that was already initiated still settles after the pilot switch is turned off.
export type Rail = "wompi" | "card";
export type RailVerdict = { ok: boolean; code: string };
type RpcResult = PromiseLike<{ data: unknown; error: { message: string } | null }>;
export type RpcClient = { rpc: (fn: string, args: Record<string, unknown>) => RpcResult };

export async function rideRailAllowed(svc: RpcClient, rideId: string, rail: Rail): Promise<RailVerdict> {
  try {
    const { data, error } = await svc.rpc("ride_rail_allowed", { p_ride: rideId, p_rail: rail });
    if (error) return { ok: false, code: "rail_check_failed" };
    const row = Array.isArray(data) ? data[0] : data;
    if (!row || typeof row !== "object") return { ok: false, code: "rail_check_failed" };
    const r = row as { ok?: unknown; code?: unknown };
    if (typeof r.ok !== "boolean" || typeof r.code !== "string" || r.code === "") return { ok: false, code: "rail_check_failed" };
    if (r.ok && r.code !== "ok") return { ok: false, code: "rail_check_failed" };   // contradictory answer: refuse
    return { ok: r.ok, code: r.code };
  } catch {
    return { ok: false, code: "rail_check_failed" };
  }
}

// The words match the CONFIRMED reason. Nothing is charged when one of these is returned.
const REFUSALS: Record<string, { error: string; status: number }> = {
  driver_needs_us_payout_account: { error: "This driver has no US payout account connected yet, so a dollar card payment could not be paid out. Choose another driver, or ask the driver to connect a US account.", status: 409 },
  driver_payout_currency_unsupported: { error: "This driver's payout account can't receive US dollars from OneRide. Choose another driver.", status: 409 },
  driver_payout_capability_unknown: { error: "We can't confirm how this driver is paid, so the payment was not started. Try again later or choose another driver.", status: 409 },
  driver_needs_local_payout_account: { error: "This driver hasn't saved a bank account or Nequi for payouts yet, so a payment in pesos could not be paid out. Choose another driver.", status: 409 },
  driver_missing: { error: "This ride has no driver yet.", status: 409 },
  rail_not_open: { error: "Paying this ride in the app isn't available yet. Pay the driver directly.", status: 409 },
  rail_check_failed: { error: "We couldn't check this payment right now. Nothing was charged. Try again.", status: 503 },
  ride_not_pesos: { error: "This ride is not priced in pesos.", status: 409 },
  pay_in_pesos: { error: "Rides in pesos are paid in the app with Nequi, PSE or a card in pesos.", status: 409 },
  ride_currency_unsupported: { error: "This ride's currency can't be paid in the app.", status: 409 },
  ride_invalid: { error: "We couldn't find that ride.", status: 404 },
  rail_unknown: { error: "This payment method can't be used for this ride.", status: 409 },
};
export function railRefusal(code: string): { error: string; status: number; code: string } {
  const f = REFUSALS[code] ?? REFUSALS.rail_check_failed;   // an unknown code is treated as a failed check, never as permission
  return { ...f, code: REFUSALS[code] ? code : "rail_check_failed" };
}
