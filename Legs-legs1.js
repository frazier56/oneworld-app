// CANDIDATE (not released, not wired). Client helpers for per-leg price + max-ETA preference.
// All calls are best-effort: a missing function (SQL not applied) returns null and never blocks a ride request.
const miss = e => e && (e.code === "PGRST202" || /Could not find the function/.test(String(e.message || "")));
const to = (p, ms = 8000) => Promise.race([p, new Promise(r => setTimeout(() => r({ data: null, error: { message: "timeout" } }), ms))]);
export async function owSetLegs(sb, id, out, ret, retAt) {
  const { data, error } = await to(sb.rpc("ride_request_set_legs", { p_request: id, p_out: out, p_return: ret, p_return_at: retAt }));
  return error ? null : data;
}
export async function owGetLegs(sb, id) {
  const { data, error } = await to(sb.rpc("ride_request_legs", { p_request: id }));
  return error ? null : data; // {class,luxury,out_amount,return_amount,return_at,total} or null
}
export async function owPrefGet(sb) { const { data, error } = await to(sb.rpc("ride_prefs_get")); return error ? null : data; }
export async function owPrefSet(sb, min) { const { data, error } = await to(sb.rpc("ride_prefs_set", { p_max_eta_min: min })); return error ? null : data; }
// Wiring (next step, one release): after ride_request_create returns id on a round trip, call owSetLegs(sb,id,outPrice,returnPrice,returnAt).
// Driver offer card: owGetLegs(sb,id) -> show "Out 46,000 · Return 40,000 · Total 86,000 COP" when return_amount is present.
// Rider: "Only drivers within N min" picker -> owPrefSet; ride_eta_offers filtering by max_eta_min is a separate step.
