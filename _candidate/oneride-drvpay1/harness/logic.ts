/* TRANSCRIBED COPY of the deployed edge-function logic (supabase function onepay-payout/logic.ts, shared by local-payout),
 * copied by hand from mcp__Supabase__get_edge_function on 18 Dec 2026 so it can run in a harness with no network.
 * Only one change: the combining-marks range in `plain` is written as \u0300-\u036f (same characters). Comments trimmed.
 * Never deployed from here. If the deployed file changes, re-copy it before trusting these results. */

export type Env = "sandbox" | "production";
export const BASE: Record<Env, string> = {
  production: "https://api.payouts.wompi.co/v1",
  sandbox: "https://api.sandbox.payouts.wompi.co/v1",
};

export type Snapshot = {
  kind: "nequi" | "bank"; bank_name: string | null; account_type: string | null; account_number: string | null;
  phone: string | null; holder_name: string | null; holder_id_type: string | null; holder_id_number: string | null; email: string | null;
};
export type Claim =
  | { action: "skip"; reason: string }
  | { action: "submit"; send_id: string; reference: string; idempotency_key: string; attempt: number; amount_minor: number; destination?: string; description?: string; snapshot: Snapshot }
  | { action: "check"; send_id: string; reference: string; idempotency_key: string; attempt: number; amount_minor: number; status: string;
      wompi_payout_id: string | null; wompi_tx_id: string | null; submitted_at: string | null; approval_alerted_at: string | null; description?: string; snapshot: Snapshot };

export interface Db {
  claim(sendId: string, env: Env): Promise<Claim>;
  note(sendId: string, reference: string, status: "submitting" | "unknown" | "pending", payoutId: string | null, txId: string | null, wompiStatus: string | null, payload: unknown): Promise<string>;
  needsApproval(sendId: string, reference: string): Promise<boolean>;
  settle(sendId: string, reference: string, txId: string | null, payload: unknown): Promise<string>;
  fail(sendId: string, reference: string, retry: boolean, code: string, message: string, payload: unknown): Promise<string>;
  due(limit: number): Promise<{ send_id: string; reason: string }[]>;
  log(msg: string, ctx?: Record<string, unknown>): void;
  identityGate?(sendId: string): Promise<{ ok: boolean; reason?: string; why?: string }>;
}

export type Http = (url: string, init: { method: string; headers: Record<string, string>; body?: string }) =>
  Promise<{ status: number; json: () => Promise<any> }>;

export type Config = {
  env: Env; apiKey: string; userId: string;
  accountId?: string;
  nequiAccountType?: string;
  approvalAlertAfterMs?: number;
  now?: () => number;
};

export function configured(c: Partial<Config>): c is Config {
  return !!c.apiKey && c.apiKey.length >= 8 && !!c.userId && c.userId.length >= 4 && (c.env === "sandbox" || c.env === "production");
}

export type Outcome =
  | "skipped" | "paid" | "already_paid" | "pending" | "awaiting_approval" | "retry" | "failed" | "unknown" | "identity_hold";

type Bank = { id: string; name: string; code?: string; achCode?: number | string; isElectronicDeposit?: boolean };

export class Wompi {
  private banks: Bank[] | null = null;
  private account: string | null = null;
  private c: Config; private http: Http;
  constructor(c: Config, http: Http) { this.c = c; this.http = http; }
  private h(extra: Record<string, string> = {}) {
    return { "x-api-key": this.c.apiKey, "user-principal-id": this.c.userId, "Content-Type": "application/json", ...extra };
  }
  async get(path: string) {
    const r = await this.http(BASE[this.c.env] + path, { method: "GET", headers: this.h() });
    return { status: r.status, body: await r.json().catch(() => ({})) };
  }
  async post(path: string, body: unknown, idem: string) {
    const r = await this.http(BASE[this.c.env] + path, { method: "POST", headers: this.h({ "idempotency-key": idem }), body: JSON.stringify(body) });
    return { status: r.status, body: await r.json().catch(() => ({})) };
  }
  async bankList(): Promise<Bank[]> {
    if (this.banks) return this.banks;
    const r = await this.get("/banks");
    const list = Array.isArray(r.body) ? r.body : Array.isArray(r.body?.data) ? r.body.data : [];
    if (r.status !== 200 || !list.length) throw new WompiDown(`banks_${r.status}`);
    this.banks = list;
    return list;
  }
  async originAccount(): Promise<string> {
    if (this.c.accountId) return this.c.accountId;
    if (this.account) return this.account;
    const r = await this.get("/accounts?status=ACTIVE");
    const list: any[] = Array.isArray(r.body?.data) ? r.body.data : [];
    if (r.status !== 200 || !list.length) throw new WompiDown(`accounts_${r.status}`);
    const wompi = list.find(a => /wompi/i.test(String(a?.bank?.name ?? a?.bank?.code ?? "")));
    this.account = String((wompi ?? list[0]).id);
    return this.account;
  }
  async byReference(reference: string): Promise<any[] | null> {
    const r = await this.get(`/transactions/${encodeURIComponent(reference)}`);
    if (r.status === 404) return [];
    if (r.status !== 200) return null;
    const d = r.body?.data;
    return Array.isArray(d?.records) ? d.records : Array.isArray(d) ? d : [];
  }
  async payout(id: string): Promise<any | null> {
    const r = await this.get(`/payouts/${encodeURIComponent(id)}`);
    return r.status === 200 ? r.body?.data ?? null : null;
  }
}
export class WompiDown extends Error {}
export class BadDestination extends Error {}

const plain = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase().replace(/[^A-Z0-9 ]/g, " ").replace(/\s+/g, " ").trim();

export function pickBank(banks: Bank[], snap: Snapshot): Bank {
  if (snap.kind === "nequi") {
    const b = banks.find(x => String(x.achCode) === "1507") ?? banks.find(x => plain(`${x.code ?? ""} ${x.name}`).includes("NEQUI"));
    if (!b) throw new BadDestination("bank_nequi_not_listed");
    return b;
  }
  const want = plain(snap.bank_name ?? "");
  if (!want) throw new BadDestination("bank_missing");
  const strip = (s: string) => plain(s).replace(/^BANCO (DE |DEL )?/, "").replace(/ S ?A$| COLOMBIA$/, "").trim();
  const w = strip(want);
  const b = banks.find(x => plain(x.name) === want) ?? banks.find(x => strip(x.name) === w)
    ?? banks.find(x => plain(String(x.code ?? "")) === want.replace(/ /g, "_"))
    ?? banks.find(x => w.length >= 4 && (strip(x.name).startsWith(w) || w.startsWith(strip(x.name))));
  if (!b) throw new BadDestination("bank_not_found");
  return b;
}

export function transactionFor(snap: Snapshot, bank: Bank, amountMinor: number, reference: string, c: Config, description = "OnePay") {
  const idType = String(snap.holder_id_type ?? "").toUpperCase();
  const legalId = String(snap.holder_id_number ?? "").replace(/[^0-9A-Za-z]/g, "");
  if (!["CC", "CE", "NIT", "PP"].includes(idType) || legalId.length < 4 || legalId === "redacted") throw new BadDestination("holder_id_missing");
  const name = String(snap.holder_name ?? "").trim();
  if (name.length < 3) throw new BadDestination("holder_name_missing");
  let accountNumber: string; let accountType: string;
  if (snap.kind === "nequi") {
    accountNumber = String(snap.phone ?? "").replace(/\D/g, "");
    if (!/^3\d{9}$/.test(accountNumber)) throw new BadDestination("nequi_phone_invalid");
    accountType = c.nequiAccountType || (bank.isElectronicDeposit ? "DEPOSITO_ELECTRONICO" : "AHORROS");
  } else {
    accountNumber = String(snap.account_number ?? "").replace(/\D/g, "");
    if (!/^\d{6,20}$/.test(accountNumber) || /^0+$/.test(accountNumber)) throw new BadDestination("account_number_invalid");
    accountType = String(snap.account_type ?? "").toUpperCase() === "CORRIENTE" ? "CORRIENTE" : "AHORROS";
  }
  if (!Number.isSafeInteger(amountMinor) || amountMinor <= 0) throw new BadDestination("amount_invalid");
  const tx: Record<string, unknown> = {
    legalIdType: idType, legalId, bankId: bank.id, accountType, accountNumber, name: name.slice(0, 80),
    amount: amountMinor, personType: idType === "NIT" ? "JURIDICA" : "NATURAL", reference,
    description: String(description || "OnePay").replace(/[^A-Za-z0-9 ]/g, "").slice(0, 30) || "OnePay",
  };
  if (snap.email && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(snap.email)) tx.email = snap.email;
  return tx;
}

const ERR_RETRY = new Set(["EXC_001", "EXC_008", "EXC_017", "EXC_018"]);
const T_DONE_BAD = new Set(["FAILED", "CANCELLED", "REJECTED"]);
const T_MOVING = new Set(["PENDING", "PROCESSING", "READY_TO_FILE", "ADDED_TO_FILE", "UNKNOWN"]);

export async function processSend(sendId: string, cfg: Config, db: Db, w: Wompi): Promise<Outcome> {
  if (db.identityGate) {
    const g = await db.identityGate(sendId);
    if (!g.ok) { db.log("payout_identity_hold", { send: sendId, reason: g.reason ?? "identity_required" }); return "identity_hold"; }
  }
  const claim = await db.claim(sendId, cfg.env);
  if (claim.action === "skip") return "skipped";
  if (claim.action === "check") return await check(claim, cfg, db, w);
  return await submit(claim, cfg, db, w);
}

async function submit(c: Extract<Claim, { action: "submit" | "check" }>, cfg: Config, db: Db, w: Wompi): Promise<Outcome> {
  let tx: Record<string, unknown>; let accountId: string;
  try {
    const bank = pickBank(await w.bankList(), c.snapshot);
    tx = transactionFor(c.snapshot, bank, c.amount_minor, c.reference, cfg, c.description);
    accountId = await w.originAccount();
  } catch (e) {
    if (e instanceof BadDestination) {
      await db.fail(c.send_id, c.reference, false, e.message, "The recipient's payout details can't be paid automatically", null);
      return "failed";
    }
    await db.fail(c.send_id, c.reference, true, (e as Error).message || "wompi_unavailable", "Wompi did not answer before the payout was sent", null);
    return "retry";
  }
  const body = { reference: c.reference, accountId, paymentType: "OTHER", transactions: [tx] };
  let r: { status: number; body: any };
  try {
    r = await w.post("/payouts", body, c.idempotency_key);
  } catch (e) {
    await db.note(c.send_id, c.reference, "unknown", null, null, null, { error: String((e as Error)?.message ?? e) });
    db.log("payout_unknown_network", { send: c.send_id, ref: c.reference });
    return "unknown";
  }
  const code = String(r.body?.code ?? "");
  if (r.status === 201 || r.status === 200) {
    const d = r.body?.data ?? {};
    const payoutId = d.payoutId ? String(d.payoutId) : null;
    if (Number(d.failed ?? 0) > 0 && Number(d.success ?? 0) === 0) {
      const recs = await w.byReference(c.reference).catch(() => null);
      const why = recs?.[0]?.failureReason ? String(recs[0].failureReason) : "transaction_refused";
      await db.fail(c.send_id, c.reference, false, "transaction_refused", why, r.body);
      return "failed";
    }
    await db.note(c.send_id, c.reference, "pending", payoutId, null, null, r.body);
    return await check({ ...c, action: "check", status: "pending", wompi_payout_id: payoutId, wompi_tx_id: null,
      submitted_at: new Date((cfg.now ?? Date.now)()).toISOString(), approval_alerted_at: null }, cfg, db, w, false);
  }
  if (r.status === 409 || code === "EXC_022") {
    await db.note(c.send_id, c.reference, "unknown", null, null, null, r.body);
    return await check({ ...c, action: "check", status: "unknown", wompi_payout_id: null, wompi_tx_id: null, submitted_at: null, approval_alerted_at: null }, cfg, db, w, false);
  }
  if (r.status >= 500) {
    await db.note(c.send_id, c.reference, "unknown", null, null, null, r.body);
    return "unknown";
  }
  const retry = r.status === 401 || r.status === 403 || ERR_RETRY.has(code) || code === "EXC_002" || !code;
  await db.fail(c.send_id, c.reference, retry, code || `http_${r.status}`, String(r.body?.message ?? "Wompi refused the payout"), r.body);
  return retry ? "retry" : "failed";
}

async function check(c: Extract<Claim, { action: "check" }>, cfg: Config, db: Db, w: Wompi, mayResend = true): Promise<Outcome> {
  const recs = await w.byReference(c.reference).catch(() => null);
  if (recs === null) return c.status === "pending" ? "pending" : "unknown";
  const mine = recs.filter(t => !t?.reference || String(t.reference) === c.reference);
  if (!mine.length) {
    const age = c.submitted_at ? (cfg.now ?? Date.now)() - Date.parse(c.submitted_at) : 0;
    if ((c.status === "unknown" || c.status === "submitting") && age > 2 * 3600_000) {
      await db.fail(c.send_id, c.reference, false, "unconfirmed",
        `Search reference ${c.reference} in the Wompi dashboard before paying by hand`, null);
      return "failed";
    }
    if (mayResend && (c.status === "unknown" || c.status === "submitting")) return await submit(c, cfg, db, w);
    return c.status === "pending" ? "pending" : "unknown";
  }
  const approved = mine.find(t => String(t.status).toUpperCase() === "APPROVED");
  if (approved) {
    const res = await db.settle(c.send_id, c.reference, approved.id ? String(approved.id) : null, approved);
    return res === "already_recorded" ? "already_paid" : "paid";
  }
  const moving = mine.find(t => T_MOVING.has(String(t.status).toUpperCase()));
  if (moving) {
    await db.note(c.send_id, c.reference, "pending", moving.payout?.id ?? c.wompi_payout_id, moving.id ? String(moving.id) : null, String(moving.status), moving);
    const payoutId = moving.payout?.id ?? c.wompi_payout_id;
    if (payoutId && !c.approval_alerted_at) {
      const p = await w.payout(String(payoutId)).catch(() => null);
      const since = c.submitted_at ? Date.parse(c.submitted_at) : 0;
      const now = (cfg.now ?? Date.now)();
      if (String(p?.status ?? moving.payout?.status ?? "") === "PENDING_APPROVAL") {
        if (!since || now - since >= (cfg.approvalAlertAfterMs ?? 10 * 60_000)) await db.needsApproval(c.send_id, c.reference);
        return "awaiting_approval";
      }
    }
    return "pending";
  }
  const bad = mine.find(t => T_DONE_BAD.has(String(t.status).toUpperCase()));
  if (bad) {
    const why = String(bad.failureReason?.code ?? bad.failureReason ?? bad.status);
    const retry = /D19/.test(why);
    await db.fail(c.send_id, c.reference, retry, String(bad.status), why, bad);
    return retry ? "retry" : "failed";
  }
  return "pending";
}

export async function sweep(cfg: Config, db: Db, w: Wompi, limit = 50) {
  const out: Record<string, number> = {};
  for (const d of await db.due(limit)) {
    let o: Outcome | "error";
    try { o = await processSend(d.send_id, cfg, db, w); }
    catch (e) { o = "error"; db.log("payout_sweep_error", { send: d.send_id, error: String((e as Error)?.message ?? e) }); }
    out[o] = (out[o] ?? 0) + 1;
  }
  return out;
}
