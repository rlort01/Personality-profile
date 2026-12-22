// Public survey endpoint. Respondents never sign in: the private link token identifies them.
// GET  ?t=TOKEN          -> { first_name, status, count }   (marks the link as started)
// POST { t, answers }    -> { ok: true }                    (scores and saves; one submission per link)
import { createClient } from "npm:@supabase/supabase-js@2.45.4";
import { score, ITEM_COUNT } from "./score.js";
import { sendMail, esc } from "./mail.ts";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
const okToken = (t: unknown) => typeof t === "string" && /^[0-9a-f]{64}$/.test(t);

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    if (req.method === "GET") {
      const t = new URL(req.url).searchParams.get("t");
      if (!okToken(t)) return json({ error: "not_found" }, 404);
      const { data: p } = await db.from("people").select("id,name,status").eq("token", t).maybeSingle();
      if (!p) return json({ error: "not_found" }, 404);
      if (p.status === "new" || p.status === "sent") await db.from("people").update({ status: "started" }).eq("id", p.id).in("status", ["new", "sent"]);
      return json({ first_name: String(p.name).split(/\s+/)[0], status: p.status === "completed" ? "completed" : "open", count: ITEM_COUNT });
    }
    if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);
    const body = await req.json().catch(() => null);
    if (!body || !okToken(body.t)) return json({ error: "not_found" }, 404);
    const s = score(body.answers);
    if (!s) return json({ error: "bad_answers" }, 400);
    const answers = body.answers.map((a: { m: number; l: number }) => ({ m: a.m, l: a.l }));
    const { data: p } = await db.from("people")
      .update({ answers, scores: s, primary_style: s.primary, secondary_style: s.secondary, status: "completed", completed_at: new Date().toISOString() })
      .eq("token", body.t).neq("status", "completed").select("id,name,grp").maybeSingle();
    if (!p) {
      const { data: q } = await db.from("people").select("status").eq("token", body.t).maybeSingle();
      return q ? json({ error: "already_completed" }, 409) : json({ error: "not_found" }, 404);
    }
    // Tell the owners someone finished (best effort).
    const app = Deno.env.get("APP_URL") ?? "";
    const { data: owners } = await db.from("team_access").select("email").eq("role", "owner");
    for (const o of owners ?? []) {
      await sendMail(o.email, `${p.name} finished the Work Style Profile`,
        `<p><b>${esc(p.name)}</b> (${esc(p.grp)}) just finished the Work Style Profile.</p>` +
        (app ? `<p><a href="${app}/dashboard.html#person=${p.id}">See the results</a></p>` : "")).catch((e) => console.error(e));
    }
    return json({ ok: true });
  } catch (e) {
    console.error(e);
    return json({ error: "server_error" }, 500);
  }
});
