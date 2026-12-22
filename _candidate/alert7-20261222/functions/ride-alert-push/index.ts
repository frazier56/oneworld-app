// ride-alert-push v6 (alert7, 22 Dec 2026: the member's own sound, and the member_alert_push queue: messages, bookings, contracts,
// jobs, events, money). Works with or without alert7.sql applied, and with any app version.
// ride-alert-push (push1, 21 Dec 2026; was alert1). Drain mode: takes no input from the caller.
// Sends each pending ride alert to EVERY registered device of that member:
//   - web push (browser or home-screen app), off unless WEB_PUSH_ENABLED=1 and the three VAPID secrets are set;
//   - the installed Android / iPhone app through Firebase Cloud Messaging (FCM HTTP v1),
//     off unless FCM_PUSH_ENABLED=1 and FCM_SERVICE_ACCOUNT_JSON (a Firebase service account key) is set.
// Rate limit and ride link are unchanged: rows are queued (and limited) by ride_alert_queue_tg.
// GET returns only public facts: whether each path is on and the shareable web push key.
// Never logs keys, tokens or message text.
import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";
import { fcmBody, webBody, type Msg, type Pref } from "./alert.ts";

const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type", "Access-Control-Allow-Methods": "GET, POST, OPTIONS" };
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { "Content-Type": "application/json", ...cors } });
const side = (t: string | null, es: boolean) => {
  const p = (t ?? "").split(" \u00b7 ");
  return p.length === 2 ? (es ? p[1] : p[0]) : (t ?? "");
};
const isEs = (l: unknown) => String(l ?? "").toLowerCase().startsWith("es");

// ---------- FCM (HTTP v1) ----------
type SA = { project_id: string; client_email: string; private_key: string; token_uri?: string };
let saCache: SA | null | undefined;
let tokCache: { t: string; exp: number } | null = null;
function fcmAccount(): SA | null {
  if (saCache !== undefined) return saCache;
  try {
    const raw = Deno.env.get("FCM_SERVICE_ACCOUNT_JSON");
    const j = raw ? JSON.parse(raw) : null;
    saCache = j && j.project_id && j.client_email && j.private_key ? j as SA : null;
  } catch { saCache = null; }
  return saCache;
}
const b64url = (b: ArrayBuffer | Uint8Array | string) => {
  const u = typeof b === "string" ? new TextEncoder().encode(b) : b instanceof Uint8Array ? b : new Uint8Array(b);
  let s = ""; for (const c of u) s += String.fromCharCode(c);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};
async function fcmToken(sa: SA): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  if (tokCache && tokCache.exp - 60 > now) return tokCache.t;
  const head = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const aud = sa.token_uri || "https://oauth2.googleapis.com/token";
  const body = b64url(JSON.stringify({ iss: sa.client_email, scope: "https://www.googleapis.com/auth/firebase.messaging", aud, iat: now, exp: now + 3600 }));
  const pem = sa.private_key.replace(/-----[^-]+-----/g, "").replace(/\s+/g, "");
  const der = Uint8Array.from(atob(pem), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey("pkcs8", der, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, new TextEncoder().encode(head + "." + body));
  const r = await fetch(aud, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: head + "." + body + "." + b64url(sig) }) });
  if (!r.ok) throw new Error("fcm_auth_" + r.status);
  const j = await r.json();
  tokCache = { t: j.access_token, exp: now + Number(j.expires_in || 3600) };
  return tokCache.t;
}
// returns "ok" | "gone" (token no longer valid) | "fail"
async function fcmSend(sa: SA, token: string, m: Msg, app: string | null, p: Pref | null): Promise<string> {
  const at = await fcmToken(sa);
  const r = await fetch(`https://fcm.googleapis.com/v1/projects/${sa.project_id}/messages:send`, {
    method: "POST", headers: { Authorization: "Bearer " + at, "Content-Type": "application/json" },
    body: JSON.stringify(fcmBody(token, m, app, p)),
  });
  if (r.ok) return "ok";
  let st = ""; try { const j = await r.json(); st = JSON.stringify(j?.error?.details ?? j?.error?.status ?? ""); } catch {}
  if (r.status === 404 || /UNREGISTERED/.test(st) || (r.status === 400 && /registration|token/i.test(st))) return "gone";
  return "fail";
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const pub = Deno.env.get("VAPID_PUBLIC_KEY");
  const priv = Deno.env.get("VAPID_PRIVATE_KEY");
  const subj = Deno.env.get("VAPID_SUBJECT");
  const webOn = Deno.env.get("WEB_PUSH_ENABLED") === "1" && !!(pub && priv && subj);
  const sa = Deno.env.get("FCM_PUSH_ENABLED") === "1" ? fcmAccount() : null;
  const fcmOn = !!sa;
  if (req.method === "GET") return json({ ok: true, on: webOn, publicKey: pub ?? null, app: fcmOn });
  if (!webOn && !fcmOn) return json({ ok: true, off: "switch" });
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  if (webOn) webpush.setVapidDetails(subj!, pub!, priv!);
  const since = new Date(Date.now() - 10 * 60 * 1000).toISOString();
  const { data: rows, error } = await db.from("ride_alert_push").select("notification_id,user_id,type,request_id")
    .eq("push_state", "pending").gt("created_at", since).order("created_at").limit(40);
  if (error) return json({ ok: false, step: "read" }, 500);
  const at = () => new Date().toISOString();
  const prefs = new Map<string, Pref | null>();
  const prefOf = async (uid: string): Promise<Pref | null> => {
    if (!prefs.has(uid)) {
      let q = await db.from("notification_preferences").select("push_enabled,alert_chime,alert_vibrate,alert_muted").eq("user_id", uid).maybeSingle();
      if (q.error) q = await db.from("notification_preferences").select("push_enabled").eq("user_id", uid).maybeSingle() as typeof q; // before alert7.sql
      prefs.set(uid, (q.data as Pref | null) ?? null);
    }
    return prefs.get(uid)!;
  };
  let sent = 0, none = 0, failed = 0, app = 0;
  // one alert to every device of one member; returns the state to store
  async function deliver(uid: string, n: { title: string | null; body: string | null; url: string }, o: { tag: string; id: string; kind: string; ttl: number }): Promise<{ state: string; devices: number }> {
    const p = await prefOf(uid);
    if (p && p.push_enabled === false) return { state: "off", devices: 0 };
    const subs = webOn ? ((await db.from("web_push_subscriptions").select("id,endpoint,p256dh,auth_key,locale,failure_count")
      .eq("user_id", uid).is("revoked_at", null)).data ?? []) : [];
    const toks = fcmOn ? ((await db.from("device_tokens").select("id,token,platform,app_version,locale,failure_count")
      .eq("user_id", uid).eq("is_active", true)).data ?? []) : [];
    if (!subs.length && !toks.length) { none++; return { state: "no_device", devices: 0 }; }
    const m = (l: unknown): Msg => ({ title: side(n.title, isEs(l)), body: side(n.body, isEs(l)).slice(0, 180), url: n.url, ...o });
    let ok = 0;
    for (const s of subs) {
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth_key } }, webBody(m(s.locale), p), { TTL: o.ttl, urgency: "high" });
        ok++;
      } catch (e) {
        const code = (e as { statusCode?: number })?.statusCode ?? 0;
        if (code === 404 || code === 410) await db.from("web_push_subscriptions").update({ revoked_at: at() }).eq("id", s.id);
        else await db.from("web_push_subscriptions").update({ failure_count: (s.failure_count ?? 0) + 1, last_failure_at: at() }).eq("id", s.id);
      }
    }
    for (const t of toks) {
      let res = "fail";
      try { res = await fcmSend(sa!, t.token, m(t.locale), t.app_version, p); } catch { res = "fail"; }
      if (res === "ok") { ok++; app++; }
      else if (res === "gone") await db.from("device_tokens").update({ is_active: false, updated_at: at() }).eq("id", t.id);
      else await db.from("device_tokens").update({ failure_count: (t.failure_count ?? 0) + 1, last_failure_at: at() }).eq("id", t.id);
    }
    if (ok) sent++; else failed++;
    return { state: ok ? "sent" : "failed", devices: ok };
  }
  for (const r of rows ?? []) {
    // claim the row first so two runs never send the same alert twice
    const { data: claim } = await db.from("ride_alert_push").update({ push_state: "sending" })
      .eq("notification_id", r.notification_id).eq("push_state", "pending").select("notification_id");
    if (!claim || !claim.length) continue;
    const { data: n } = await db.from("notifications").select("title,body,action_url").eq("id", r.notification_id).maybeSingle();
    const d = n ? await deliver(r.user_id, { title: n.title, body: n.body, url: n.action_url ?? "/rides" }, { tag: r.type + ":" + (r.request_id ?? ""), id: r.notification_id, kind: "ride", ttl: 120 })
      : (none++, { state: "no_device", devices: 0 });
    await db.from("ride_alert_push").update({ push_state: d.state, pushed_at: at(), devices: d.devices }).eq("notification_id", r.notification_id);
  }
  // alert7: everything that is not a ride. No table yet (before alert7.sql) = nothing to do.
  const { data: more } = await db.from("member_alert_push").select("id,source,source_id,user_id,kind,tag,title,body,url")
    .eq("push_state", "pending").order("queued_at").limit(40);
  for (const r of more ?? []) {
    const { data: claim } = await db.from("member_alert_push").update({ push_state: "sending" }).eq("id", r.id).eq("push_state", "pending").select("id");
    if (!claim || !claim.length) continue;
    let n: { title: string | null; body: string | null; url: string } | null = null, seen = false;
    if (r.source === "message") {
      const [{ data: g }, { data: c }] = await Promise.all([
        db.from("messages").select("read_at,deleted_at").eq("id", r.source_id).maybeSingle(),
        db.from("message_receipts").select("read_at").eq("message_id", r.source_id).eq("user_id", r.user_id).maybeSingle()]);
      seen = !g || !!g.deleted_at || !!g.read_at || !!c?.read_at;
      n = { title: r.title, body: r.body, url: r.url ?? "/social/messages" };
    } else {
      const { data: g } = await db.from("notifications").select("title,body,action_url,read_at").eq("id", r.source_id).maybeSingle();
      seen = !g || !!g.read_at;
      if (g) n = { title: g.title, body: g.body, url: g.action_url ?? "/" };
    }
    const d = seen || !n ? { state: "seen", devices: 0 } : await deliver(r.user_id, n, { tag: r.tag, id: r.source_id, kind: r.kind, ttl: 14400 });
    await db.from("member_alert_push").update({ push_state: d.state, pushed_at: at(), devices: d.devices }).eq("id", r.id);
  }
  return json({ ok: true, sent, app, no_device: none, failed });
});
