// Pure decision logic for ride-platform-verify. No network, no database: unit-tested in node.
export type Verdict = {
  account?: { platform_match?: boolean; name_match?: boolean; owner_only_view?: boolean };
  stats?: { platform_match?: boolean; rating?: number | string | null; trips?: number | string | null; member_since?: string | null };
  looks_edited?: boolean; same_screen?: boolean; confidence?: number | string;
};
export type Decision = {
  status: "verified" | "pending_review" | "rejected";
  reason: string;
  rating: number | null; trips: number | null; since: string | null;
};
export const PLATFORMS = ["uber", "didi", "rappi", "indrive"] as const;
const num = (v: unknown): number | null => {
  if (v === null || v === undefined || v === "") return null;
  const n = typeof v === "number" ? v : Number(String(v).replace(",", "."));
  return Number.isFinite(n) ? n : null;
};
export const cleanDate = (v: unknown, now = new Date()): string | null => {
  const m = String(v ?? "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  const y = +m[1], mo = +m[2], d = +m[3];
  if (y < 2008 || mo < 1 || mo > 12 || d < 1 || d > 31) return null;
  const dt = new Date(Date.UTC(y, mo - 1, d));
  if (dt.getUTCMonth() !== mo - 1 || dt.getTime() > now.getTime()) return null;
  return `${m[1]}-${m[2]}-${m[3]}`;
};
// verified only when every check passes with high confidence; a clear wrong-screen answer is rejected (driver retries);
// anything uncertain goes to a person (pending_review). The model never decides on its own that a driver is lying.
export function decide(v: Verdict | null, now = new Date()): Decision {
  const none = { rating: null, trips: null, since: null };
  if (!v || typeof v !== "object") return { status: "pending_review", reason: "check_unavailable", ...none };
  const a = v.account ?? {}, s = v.stats ?? {};
  const rating = num(s.rating), tripsN = num(s.trips);
  const trips = tripsN !== null && Number.isInteger(tripsN) && tripsN >= 0 ? tripsN : null;
  const since = cleanDate(s.member_since, now);
  const ok = rating !== null && rating >= 0 && rating <= 5 ? Math.round(rating * 100) / 100 : null;
  const base = { rating: ok, trips, since };
  if (a.platform_match === false || s.platform_match === false) return { status: "rejected", reason: "not_platform", ...base };
  if (v.same_screen === true) return { status: "rejected", reason: "same_screen", ...base };
  if (a.owner_only_view === false) return { status: "rejected", reason: "public_page", ...base };
  if (v.looks_edited === true) return { status: "pending_review", reason: "edited", ...base };
  if (a.name_match !== true) return { status: "pending_review", reason: "name_mismatch", ...base };
  if (ok === null) return { status: "pending_review", reason: "rating_unreadable", ...base };
  const conf = num(v.confidence) ?? 0;
  if (a.platform_match !== true || s.platform_match !== true || a.owner_only_view !== true) return { status: "pending_review", reason: "unclear", ...base };
  if (conf < 0.85) return { status: "pending_review", reason: "unclear", ...base };
  return { status: "verified", reason: "verified", ...base };
}
// DRVHIST2: one durable submission key per unit of work; both private paths are derived from it, so a retry reuses the same pair.
export const keyOk = (k: unknown): k is string => typeof k === "string" && /^[A-Za-z0-9_-]{8,64}$/.test(k);
export const pathsFor = (uid: string, platform: string, key: string) => ({ account: `${uid}/${platform}/${key}-a.jpg`, rating: `${uid}/${platform}/${key}-r.jpg` });
