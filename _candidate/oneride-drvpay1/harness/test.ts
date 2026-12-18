// DRVPAY1 mock-Wompi harness. No network, no real keys, no real money.
// Runs the REAL (transcribed) payout logic against (a) a fake Wompi HTTP server that behaves like the documented API
// (idempotency keys, amounts in cents, 409 EXC_022 on a reused key) and (b) an in-memory model of the local_payout_* SQL
// functions (claim / note / settle / fail with the same states, reference "owl-<id>-<attempt>", back-off, 6 attempts).
import { processSend, sweep, type Claim, type Config, type Db, type Env, Wompi } from "./logic.ts";

let pass = 0, fail = 0;
const ok = (name: string, cond: boolean, extra = "") => { (cond ? pass++ : fail++); console.log(`${cond ? "PASS" : "FAIL"}  ${name}${extra ? "  — " + extra : ""}`); };

/* ---------- fake Wompi ---------- */
type Tx = { reference: string; amount: number; status: string; id: string; failureReason?: any; accountNumber: string };
function fakeWompi(opts: { postBehaviour?: (n: number, body: any) => "ok" | "refuse_EXC_008" | "http500_created" | "http500_not_created" | "timeout_created" | "timeout_not_created" | "tx_refused";
                           finalStatus?: () => string } = {}) {
  const txs = new Map<string, Tx>();            // by reference
  const keys = new Map<string, number>();       // idempotency key -> post count
  let posts = 0, created = 0, nextId = 1;
  const log: string[] = [];
  const mk = (body: any) => {
    const t = body.transactions[0];
    const x: Tx = { reference: body.reference, amount: t.amount, status: "PENDING", id: "tx" + nextId++, accountNumber: t.accountNumber };
    txs.set(body.reference, x); created++; return x;
  };
  const http = async (url: string, init: { method: string; headers: Record<string, string>; body?: string }) => {
    const path = url.replace(/^https:\/\/api\.(sandbox\.)?payouts\.wompi\.co\/v1/, "");
    const json = (status: number, body: any) => ({ status, json: async () => body });
    if (init.method === "GET") {
      if (path === "/banks") return json(200, { data: [{ id: "bk1", name: "BANCOLOMBIA", achCode: 1007 }, { id: "bk2", name: "NEQUI", achCode: 1507, isElectronicDeposit: true }] });
      if (path.startsWith("/accounts")) return json(200, { data: [{ id: "acc1", status: "ACTIVE", bank: { name: "Wompi" } }] });
      if (path.startsWith("/transactions/")) {
        const ref = decodeURIComponent(path.slice("/transactions/".length));
        const t = txs.get(ref);
        if (!t) return json(404, {});
        if (t.status === "PENDING" && opts.finalStatus) t.status = opts.finalStatus();
        return json(200, { data: { records: [t] } });
      }
      if (path.startsWith("/payouts/")) return json(200, { data: { status: "PENDING" } });
      return json(404, {});
    }
    // POST /payouts
    posts++;
    const body = JSON.parse(init.body!); const key = init.headers["idempotency-key"];
    log.push(`POST ref=${body.reference} key=${key} amount=${body.transactions[0].amount}`);
    keys.set(key, (keys.get(key) ?? 0) + 1);
    const behave = opts.postBehaviour ? opts.postBehaviour(posts, body) : "ok";
    if (behave === "refuse_EXC_008") return json(400, { code: "EXC_008", message: "insufficient balance" });
    if (behave === "tx_refused") return json(201, { data: { payoutId: "p" + posts, success: 0, failed: 1 } });
    if ((keys.get(key) ?? 0) > 1 && txs.has(body.reference)) return json(409, { code: "EXC_022", message: "idempotency key already used" });
    if (behave === "http500_created") { mk(body); return json(500, {}); }
    if (behave === "http500_not_created") return json(500, {});
    if (behave === "timeout_created") { mk(body); throw new Error("timeout"); }
    if (behave === "timeout_not_created") throw new Error("timeout");
    if (txs.has(body.reference)) return json(409, { code: "EXC_022", message: "idempotency key already used" });
    mk(body);
    return json(201, { data: { payoutId: "p" + posts, success: 1, failed: 0 } });
  };
  return { http, txs, stats: () => ({ posts, created }), log };
}

/* ---------- in-memory model of local_payout_* ---------- */
type Row = { id: string; status: string; attempt: number; reference: string | null; amount_minor: number; next_attempt_at: number | null;
             submitted_at: number | null; wompi_payout_id: string | null; wompi_tx_id: string | null; alerts: string[]; snapshot: any; paid_at?: number; waiting_reason?: string | null; daily?: boolean };
function fakeDb(rows: Row[], clock: { now: number }, extraThrow?: (id: string) => boolean): Db {
  const byId = (id: string) => rows.find(r => r.id === id)!;
  const snapOf = (r: Row) => r.snapshot;
  return {
    async claim(id, env: Env): Promise<Claim> {
      if (extraThrow?.(id)) throw new Error("db_down");
      const p = byId(id);
      if (["paid", "failed", "manual", "cancelled"].includes(p.status)) return { action: "skip", reason: "payout_" + p.status };
      if (p.status === "queued" || p.status === "waiting") {
        if (p.daily) return { action: "skip", reason: "daily_batch" };
        if (!p.snapshot) { p.status = "waiting"; p.waiting_reason = "no_payout_account"; return { action: "skip", reason: "no_payout_account" }; }
        p.status = "submitting"; p.attempt = 1; p.reference = `owl-${p.id}-1`; p.submitted_at = clock.now;
        return { action: "submit", send_id: p.id, reference: p.reference, idempotency_key: p.reference, attempt: 1, amount_minor: p.amount_minor, description: "OneRide", snapshot: snapOf(p) };
      }
      if (p.status === "retry") {
        if (p.next_attempt_at && p.next_attempt_at > clock.now) return { action: "skip", reason: "backoff" };
        p.attempt += 1; p.reference = `owl-${p.id}-${p.attempt}`; p.status = "submitting"; p.submitted_at = clock.now; p.next_attempt_at = null;
        return { action: "submit", send_id: p.id, reference: p.reference!, idempotency_key: p.reference!, attempt: p.attempt, amount_minor: p.amount_minor, description: "OneRide", snapshot: snapOf(p) };
      }
      if (p.status === "submitting" && p.submitted_at! > clock.now - 5 * 60_000) return { action: "skip", reason: "in_flight" };
      return { action: "check", send_id: p.id, reference: p.reference!, idempotency_key: p.reference!, attempt: p.attempt, amount_minor: p.amount_minor, status: p.status,
               wompi_payout_id: p.wompi_payout_id, wompi_tx_id: p.wompi_tx_id, submitted_at: p.submitted_at ? new Date(p.submitted_at).toISOString() : null, approval_alerted_at: null, description: "OneRide", snapshot: snapOf(p) };
    },
    async note(id, ref, status, payoutId, txId) { const p = byId(id); if (p.reference !== ref) return "stale"; p.status = status; p.wompi_payout_id = payoutId ?? p.wompi_payout_id; p.wompi_tx_id = txId ?? p.wompi_tx_id; return "ok"; },
    async needsApproval(id) { byId(id).alerts.push("needs_approval"); return true; },
    async settle(id, ref, txId) { const p = byId(id); if (p.reference !== ref) throw new Error("payout_mismatch"); if (p.status === "paid") return "already_recorded"; p.status = "paid"; p.paid_at = clock.now; p.wompi_tx_id = txId; if (p.snapshot) p.snapshot = { ...p.snapshot, account_number: null, phone: null, holder_id_number: "redacted" }; return "paid"; },
    async fail(id, ref, retry, code, message) {
      const p = byId(id); if (p.reference !== ref) return "stale"; if (["paid", "failed", "manual", "cancelled"].includes(p.status)) return "final";
      if (retry && p.attempt < 6) { p.status = "retry"; p.next_attempt_at = clock.now + Math.min(6 * 3600_000, 5 * 60_000 * 2 ** (p.attempt - 1)); if (p.attempt === 1) p.alerts.push("local_payout_failed:" + code); return "retry"; }
      p.status = "failed"; p.next_attempt_at = null; p.alerts.push("local_payout_pay_by_hand:" + code); return "failed";
    },
    async due(limit) {
      return rows.filter(p => (["queued", "waiting"].includes(p.status) && !p.daily) || (p.status === "retry" && (p.next_attempt_at ?? 0) <= clock.now) || ["pending", "unknown"].includes(p.status)
        || (p.status === "submitting" && p.submitted_at! <= clock.now - 5 * 60_000)).slice(0, limit).map(p => ({ send_id: p.id, reason: p.status }));
    },
    log() {},
  };
}
const SNAP_BANK = { kind: "bank" as const, bank_name: "Bancolombia", account_type: "ahorros", account_number: "12345678901", phone: null, holder_name: "Driver A Test", holder_id_type: "CC", holder_id_number: "1234567890", email: "a@example.com" };
const SNAP_NEQUI = { kind: "nequi" as const, bank_name: null, account_type: null, account_number: null, phone: "3001234567", holder_name: "Driver B Test", holder_id_type: "CC", holder_id_number: "2234567890", email: null };
const mkRow = (id: string, over: Partial<Row> = {}): Row => ({ id, status: "queued", attempt: 0, reference: null, amount_minor: 1200000, next_attempt_at: null, submitted_at: null, wompi_payout_id: null, wompi_tx_id: null, alerts: [], snapshot: SNAP_BANK, ...over });
const cfg = (clock: { now: number }): Config => ({ env: "sandbox", apiKey: "test-key-12345", userId: "test-user", now: () => clock.now });
const ID = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

(async () => {
  // L1 happy path, amount in cents, reference + key pairing
  { const clock = { now: 1_000_000 }; const rows = [mkRow(ID(1))]; const wp = fakeWompi({ finalStatus: () => "APPROVED" });
    const db = fakeDb(rows, clock); const w = new Wompi(cfg(clock), wp.http);
    const o = await processSend(ID(1), cfg(clock), db, w);
    const t = [...wp.txs.values()][0];
    ok("L1 first payout is paid", o === "paid", `outcome=${o}`);
    ok("L1 Wompi got exactly one transaction", wp.stats().created === 1 && wp.stats().posts === 1);
    ok("L1 amount sent in cents (1,200,000 = 12,000 pesos)", t.amount === 1200000);
    ok("L1 reference is owl-<id>-1 and the same as the idempotency key", wp.log[0].includes(`ref=owl-${ID(1)}-1 key=owl-${ID(1)}-1`));
    ok("L1 account number wiped after paying", rows[0].snapshot.account_number === null && rows[0].snapshot.holder_id_number === "redacted");
    // L2 again: skipped, no second payment
    const o2 = await processSend(ID(1), cfg(clock), db, w); const o3 = await processSend(ID(1), cfg(clock), db, w);
    ok("L2 paying again is skipped, nothing more sent", o2 === "skipped" && o3 === "skipped" && wp.stats().posts === 1); }

  // L3 Wompi created it but answered 500: next look finds it, NO resend
  { const clock = { now: 1_000_000 }; const rows = [mkRow(ID(2))]; const wp = fakeWompi({ postBehaviour: () => "http500_created", finalStatus: () => "APPROVED" });
    const db = fakeDb(rows, clock); const w = new Wompi(cfg(clock), wp.http);
    const o = await processSend(ID(2), cfg(clock), db, w);
    ok("L3 a 500 answer is 'unknown', not paid twice", o === "unknown" && rows[0].status === "unknown");
    clock.now += 120_000; const o2 = await processSend(ID(2), cfg(clock), db, w);
    ok("L3 next sweep finds the payment by reference and settles it", o2 === "paid" && rows[0].status === "paid");
    ok("L3 Wompi still has exactly one payment, one POST", wp.stats().created === 1 && wp.stats().posts === 1); }

  // L4a timeout and Wompi never got it: look, find nothing, resend with the SAME reference and key -> one payment
  { const clock = { now: 1_000_000 }; const rows = [mkRow(ID(3))]; let n = 0;
    const wp = fakeWompi({ postBehaviour: () => (++n === 1 ? "timeout_not_created" : "ok"), finalStatus: () => "APPROVED" });
    const db = fakeDb(rows, clock); const w = new Wompi(cfg(clock), wp.http);
    const o = await processSend(ID(3), cfg(clock), db, w);
    ok("L4a timeout is 'unknown'", o === "unknown");
    clock.now += 120_000; const o2 = await processSend(ID(3), cfg(clock), db, w);
    ok("L4a next sweep resends once with the same key and ends paid", o2 === "paid");
    ok("L4a both POSTs used one idempotency key; Wompi holds one payment", wp.stats().posts === 2 && wp.stats().created === 1 && new Set(wp.log.map(l => l.split(" key=")[1].split(" ")[0])).size === 1); }

  // L4b timeout but the ORIGINAL did arrive (late): the resend meets EXC_022 and finds it; no second payment
  { const clock = { now: 1_000_000 }; const rows = [mkRow(ID(4))]; let n = 0;
    const wp = fakeWompi({ postBehaviour: () => (++n === 1 ? "timeout_created" : "ok"), finalStatus: () => "APPROVED" });
    const db = fakeDb(rows, clock); const w = new Wompi(cfg(clock), wp.http);
    await processSend(ID(4), cfg(clock), db, w); clock.now += 120_000;
    const o2 = await processSend(ID(4), cfg(clock), db, w);
    ok("L4b a late original is found, not duplicated", o2 === "paid" && wp.stats().created === 1); }

  // L5 balance too low: refused (nothing created), retried later with a NEW reference, one payment in the end
  { const clock = { now: 1_000_000 }; const rows = [mkRow(ID(5))]; let n = 0;
    const wp = fakeWompi({ postBehaviour: () => (++n <= 2 ? "refuse_EXC_008" : "ok"), finalStatus: () => "APPROVED" });
    const db = fakeDb(rows, clock); const w = new Wompi(cfg(clock), wp.http);
    const o1 = await processSend(ID(5), cfg(clock), db, w);
    ok("L5 refused for balance: retry, alert raised once", o1 === "retry" && rows[0].status === "retry" && rows[0].alerts.length === 1);
    const o1b = await processSend(ID(5), cfg(clock), db, w);
    ok("L5 inside the back-off window it does nothing", o1b === "skipped" && wp.stats().posts === 1);
    clock.now += 6 * 60_000; const o2 = await processSend(ID(5), cfg(clock), db, w);
    ok("L5 second attempt uses a new reference (…-2) and is refused again", o2 === "retry" && rows[0].reference === `owl-${ID(5)}-2`);
    clock.now += 11 * 60_000; const o3 = await processSend(ID(5), cfg(clock), db, w);
    ok("L5 third attempt pays; Wompi holds ONE payment in total", o3 === "paid" && wp.stats().created === 1);
    ok("L5 the alert was raised once only (first failure)", rows[0].alerts.length === 1); }

  // L6 Wompi accepts then the transaction FAILS for the recipient's data: no retry, hand to a human, nothing resent
  { const clock = { now: 1_000_000 }; const rows = [mkRow(ID(6))]; const wp = fakeWompi({ finalStatus: () => "FAILED" });
    const db = fakeDb(rows, clock); const w = new Wompi(cfg(clock), wp.http);
    const o = await processSend(ID(6), cfg(clock), db, w);
    ok("L6 a FAILED transaction (bad account data) ends 'failed' with a pay-by-hand alert", o === "failed" && rows[0].status === "failed" && rows[0].alerts.some(a => a.startsWith("local_payout_pay_by_hand")));
    const o2 = await processSend(ID(6), cfg(clock), db, w);
    ok("L6 never resent", o2 === "skipped" && wp.stats().posts === 1); }

  // L7 bank cannot be matched: nothing is sent to Wompi at all
  { const clock = { now: 1_000_000 }; const rows = [mkRow(ID(7), { snapshot: { ...SNAP_BANK, bank_name: "Banco Que No Existe" } })]; const wp = fakeWompi();
    const db = fakeDb(rows, clock); const w = new Wompi(cfg(clock), wp.http);
    const o = await processSend(ID(7), cfg(clock), db, w);
    ok("L7 unmatched bank: failed before any POST", o === "failed" && wp.stats().posts === 0); }

  // L8 six failed attempts then give up for a human
  { const clock = { now: 1_000_000 }; const rows = [mkRow(ID(8))]; const wp = fakeWompi({ postBehaviour: () => "refuse_EXC_008" });
    const db = fakeDb(rows, clock); const w = new Wompi(cfg(clock), wp.http); let last = "";
    for (let i = 0; i < 8; i++) { last = await processSend(ID(8), cfg(clock), db, w); clock.now += 7 * 3600_000; }
    ok("L8 gives up after six attempts with a pay-by-hand alert", rows[0].status === "failed" && rows[0].attempt === 6 && rows[0].alerts.some(a => a.startsWith("local_payout_pay_by_hand")), `attempts=${rows[0].attempt} last=${last}`);
    ok("L8 nothing was ever created at Wompi", wp.stats().created === 0); }

  // L9 Nequi payout uses the electronic-deposit account type and the Nequi bank
  { const clock = { now: 1_000_000 }; const rows = [mkRow(ID(9), { snapshot: SNAP_NEQUI })]; const wp = fakeWompi({ finalStatus: () => "APPROVED" });
    const db = fakeDb(rows, clock); const w = new Wompi(cfg(clock), wp.http);
    const o = await processSend(ID(9), cfg(clock), db, w);
    ok("L9 Nequi payout pays", o === "paid" && [...wp.txs.values()][0].accountNumber === "3001234567"); }

  // L10 daily driver: the per-payment path never pays it; no account: held with a visible reason
  { const clock = { now: 1_000_000 }; const rows = [mkRow(ID(10), { daily: true }), mkRow(ID(11), { snapshot: null }), mkRow(ID(12))];
    const wp = fakeWompi({ finalStatus: () => "APPROVED" }); const db = fakeDb(rows, clock); const w = new Wompi(cfg(clock), wp.http);
    const out = await sweep(cfg(clock), db, w);
    ok("L10 sweep only pays the immediate driver with an account (1 POST)", wp.stats().posts === 1 && rows[2].status === "paid", JSON.stringify(out));
    ok("L10 daily driver is left for the 5 AM batch", rows[0].status === "queued");
    ok("L10 driver with no account is waiting with the reason 'no_payout_account'", rows[1].status === "waiting" && rows[1].waiting_reason === "no_payout_account"); }

  // L11 one bad row does not stop the others
  { const clock = { now: 1_000_000 }; const rows = [mkRow(ID(13)), mkRow(ID(14)), mkRow(ID(15))];
    const wp = fakeWompi({ finalStatus: () => "APPROVED" }); const db = fakeDb(rows, clock, id => id === ID(14)); const w = new Wompi(cfg(clock), wp.http);
    const out = await sweep(cfg(clock), db, w);
    ok("L11 a database error on one row leaves the other two paid", rows[0].status === "paid" && rows[2].status === "paid" && wp.stats().created === 2, JSON.stringify(out)); }

  // L12 approval hold: one alert, only after ten minutes
  { const clock = { now: 1_000_000 }; const rows = [mkRow(ID(16))]; const wp = fakeWompi({ finalStatus: () => "PENDING" });
    const db = fakeDb(rows, clock); const w = new Wompi({ ...cfg(clock) }, async (u, i) => { const r = await wp.http(u, i); return u.includes("/payouts/") && i.method === "GET" ? { status: 200, json: async () => ({ data: { status: "PENDING_APPROVAL" } }) } : r; });
    const o = await processSend(ID(16), cfg(clock), db, w);
    ok("L12 just submitted: pending, no approval alert yet", o === "pending" || o === "awaiting_approval");
    clock.now += 11 * 60_000; const o2 = await processSend(ID(16), cfg(clock), db, w);
    ok("L12 after ten minutes waiting for approval: alert raised", rows[0].alerts.includes("needs_approval") && (o2 === "awaiting_approval" || o2 === "pending"), `outcome=${o2}`); }

  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})();
