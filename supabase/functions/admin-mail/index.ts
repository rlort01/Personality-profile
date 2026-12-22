// Dashboard email actions. Caller must be signed in and listed in team_access.
// { action: "invite", ids: [uuid...], message?: string }  -> emails each person their survey link (owner/editor)
// { action: "access", email }                             -> tells someone they were given dashboard access (owner)
import { createClient } from "npm:@supabase/supabase-js@2.45.4";
import { sendMail, esc } from "./mail.ts";

const cors = {
  "Access-Control-Allow-Origin": Deno.env.get("APP_URL") ?? "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  try {
    const app = Deno.env.get("APP_URL") ?? "";
    if (!app) return json({ error: "not_configured" }, 500);
    const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const jwt = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
    const { data: u } = jwt ? await db.auth.getUser(jwt) : { data: null };
    const me = u?.user?.email?.toLowerCase();
    if (!me) return json({ error: "not_signed_in" }, 401);
    const { data: acc } = await db.from("team_access").select("role").eq("email", me).maybeSingle();
    const role = acc?.role;
    if (!role) return json({ error: "no_access" }, 403);
    const body = await req.json().catch(() => ({}));

    if (body.action === "invite") {
      if (role !== "owner" && role !== "editor") return json({ error: "read_only" }, 403);
      const ids = Array.isArray(body.ids) ? body.ids.filter((x: unknown) => typeof x === "string").slice(0, 200) : [];
      if (!ids.length) return json({ error: "bad_request" }, 400);
      const note = String(body.message ?? "").trim().slice(0, 1500);
      const { data: people } = await db.from("people").select("id,name,email,token,status,sent_count").in("id", ids);
      const results: Record<string, string> = {};
      for (const p of people ?? []) {
        if (!p.email) { results[p.id] = "no_email"; continue; }
        if (p.status === "completed") { results[p.id] = "already_completed"; continue; }
        const first = String(p.name).split(/\s+/)[0];
        const link = `${app}/take.html#t=${p.token}`;
        const html =
          `<p>Hi ${esc(first)},</p>` +
          (note ? `<p>${esc(note).replace(/\n/g, "<br>")}</p>` :
            `<p>We'd like you to take a short Work Style Profile. It helps us understand how you like to work and communicate, so we can set up the best working relationships.</p>`) +
          `<p>It takes about 10 minutes. There are no right or wrong answers. Just pick what fits you best.</p>` +
          `<p style="margin:28px 0"><a href="${link}" style="background:#1d2433;color:#fff;text-decoration:none;padding:12px 22px;border-radius:8px;font-weight:600">Start the profile</a></p>` +
          `<p style="color:#5b6478;font-size:13px">This link is just for you. Please don't forward it.</p>`;
        try {
          await sendMail(p.email, p.sent_count ? "Reminder: your Work Style Profile" : "Your Work Style Profile", html, me);
          await db.from("people").update({ sent_count: (p.sent_count ?? 0) + 1, last_sent_at: new Date().toISOString() }).eq("id", p.id);
          // Only new -> sent. They may have opened or finished it since the list was read.
          await db.from("people").update({ status: "sent" }).eq("id", p.id).eq("status", "new");
          results[p.id] = "sent";
        } catch (e) {
          console.error(e);
          results[p.id] = "failed";
        }
      }
      return json({ ok: true, results });
    }

    if (body.action === "access") {
      if (role !== "owner") return json({ error: "owner_only" }, 403);
      const email = String(body.email ?? "").trim().toLowerCase();
      const { data: row } = await db.from("team_access").select("role").eq("email", email).maybeSingle();
      if (!row) return json({ error: "not_found" }, 404);
      await sendMail(email, "You've been given access to the Work Style Profile results",
        `<p>Hi,</p><p>${esc(me)} gave you ${row.role === "viewer" ? "view" : row.role} access to the Work Style Profile results.</p>` +
        `<p style="margin:28px 0"><a href="${app}/dashboard.html" style="background:#1d2433;color:#fff;text-decoration:none;padding:12px 22px;border-radius:8px;font-weight:600">Open the dashboard</a></p>` +
        `<p style="color:#5b6478;font-size:13px">Sign in with this email address. You'll get a one-time sign-in link.</p>`, me);
      return json({ ok: true });
    }
    return json({ error: "bad_request" }, 400);
  } catch (e) {
    console.error(e);
    return json({ error: "server_error" }, 500);
  }
});
