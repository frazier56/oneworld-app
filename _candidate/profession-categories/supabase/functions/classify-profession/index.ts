// CANDIDATE ONLY. NOT DEPLOYED. Mirrors translate-content: Gemini via the existing GEMINI_API_KEY secret (no new secret needed).
import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "npm:@supabase/supabase-js@2.57.2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const SLUGS = ["events","music","model","transport","cleaning","security","dental","wellness","beauty","admin","marketing","photo","realestate","home","food","other"];
const MODELS = ["gemini-2.5-flash","gemini-flash-latest","gemini-2.5-flash-lite"];
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  try {
    const url = Deno.env.get("SUPABASE_URL")!;
    const jwt = (req.headers.get("Authorization") || "").replace("Bearer ", "");
    const anon = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!);
    const { data: u } = await anon.auth.getUser(jwt);
    const userId = u?.user?.id ?? null;
    if (!userId) return json({ category: null, confidence: 0, error: "unauthorized" }, 401);

    const body = await req.json().catch(() => ({}));
    const text = String(body.text ?? "").trim().slice(0, 120);
    if (text.length < 2) return json({ category: null, confidence: 0, error: "empty" });

    const key = Deno.env.get("GEMINI_API_KEY");
    if (!key) return json({ category: null, confidence: 0, error: "no key" });

    const prompt = `Map this job description (English or Spanish, Colombia) to ONE category slug from: ${SLUGS.join(", ")}.
Use "other" only if none fit. Return ONLY a JSON object: {"category":"<slug>","confidence":<0..1>,"suggested_label":"<short English label if other, else empty>"}.
Job: ${JSON.stringify(text)}`;

    let out: { category?: string; confidence?: number; suggested_label?: string } | null = null;
    for (const model of MODELS) {
      try {
        const r = await fetch("https://generativelanguage.googleapis.com/v1beta/openai/chat/completions", {
          method: "POST",
          headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
          body: JSON.stringify({ model, temperature: 0.2, messages: [{ role: "user", content: prompt }] }),
        });
        if (!r.ok) continue;
        const txt = (await r.json())?.choices?.[0]?.message?.content ?? "";
        out = JSON.parse(txt.slice(txt.indexOf("{"), txt.lastIndexOf("}") + 1));
        break;
      } catch (_) { /* try next model */ }
    }
    if (!out) return json({ category: null, confidence: 0, error: "ai unavailable" });

    const category = SLUGS.includes(String(out.category)) ? String(out.category) : "other";
    const confidence = Math.max(0, Math.min(1, Number(out.confidence) || 0));

    // Low confidence or Other -> review queue so the list can grow (service role; reuses taxonomy_suggestions).
    let reviewQueued: boolean | undefined;
    if (category === "other" || confidence < 0.6) {
      reviewQueued = false;
      try {
        const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
        const { error: qErr } = await admin.from("taxonomy_suggestions").insert({
          user_id: userId,
          custom_text: text,
          ai_suggested_category: category === "other" ? (String(out.suggested_label || "").slice(0, 80) || "other") : category,
          status: "pending",
        });
        if (qErr) console.error("classify-profession: review queue insert failed", qErr.message);
        else reviewQueued = true;
      } catch (e) {
        console.error("classify-profession: review queue insert threw", String(e));
      }
    }
    if (reviewQueued === false) return json({ category, confidence, review_queued: false });
    return json({ category, confidence });
  } catch (_e) {
    return json({ category: null, confidence: 0, error: "failed" });
  }
});
