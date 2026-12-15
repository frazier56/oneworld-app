// CANDIDATE SOURCE. NOT DEPLOYED. No welcome-email function exists in production today.
// Sends the welcome email at most once per member, decided by the database (claim_welcome_email()).
// v12: THIS FUNCTION IS THE ONLY OWNER OF THE CLAIM. The browser only invokes it (once per context) and never calls claim_welcome_email itself.
// Needs migration_onboarding_v10_idempotent_complete.sql applied first.
// NOTE: send-transactional-email has no "welcome" template in its registry; add one before deploying.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  const json = (b: unknown, s = 200) =>
    new Response(JSON.stringify(b), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });
  try {
    const auth = req.headers.get("Authorization") ?? "";
    const url = Deno.env.get("SUPABASE_URL")!;
    const anon = Deno.env.get("SUPABASE_ANON_KEY")!;
    // Act as the caller, so auth.uid() inside claim_welcome_email() is the member.
    const asUser = createClient(url, anon, { global: { headers: { Authorization: auth } } });
    const { data: u, error: ue } = await asUser.auth.getUser();
    if (ue || !u?.user?.email) return json({ error: "not signed in" }, 401);

    // Atomic claim: true only for the first caller across all tabs, browsers and devices.
    const { data: claimed, error: ce } = await asUser.rpc("claim_welcome_email");
    if (ce) return json({ error: "claim failed" }, 500);
    if (claimed !== true) return json({ sent: false, reason: "already claimed" });

    const body = await req.json().catch(() => ({}));
    const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const { error: se } = await admin.functions.invoke("send-transactional-email", {
      body: {
        templateName: "welcome",
        recipientEmail: u.user.email,
        idempotencyKey: `welcome-${u.user.id}`,
        templateData: { name: body?.name ?? "" },
      },
    });
    if (se) return json({ sent: false, error: "send failed" }, 502);
    return json({ sent: true });
  } catch (_e) {
    return json({ error: "unexpected" }, 500);
  }
});
