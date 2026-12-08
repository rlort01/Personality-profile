// Emails a one-time sign-in link, only to addresses listed in team_access.
// Always answers { ok: true } so the page doesn't reveal who has access.
import { createClient } from "npm:@supabase/supabase-js@2.45.4";
import { sendMail } from "./mail.ts";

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
    const body = await req.json().catch(() => ({}));
    const email = String(body?.email ?? "").trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || email.length > 254) return json({ error: "bad_email" }, 400);
    const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const { data: acc } = await db.from("team_access").select("email").eq("email", email).maybeSingle();
    if (!acc || !app) return json({ ok: true });

    let { data: link, error } = await db.auth.admin.generateLink({ type: "magiclink", email });
    if (error) {
      await db.auth.admin.createUser({ email, email_confirm: true });
      ({ data: link, error } = await db.auth.admin.generateLink({ type: "magiclink", email }));
    }
    const hashed = link?.properties?.hashed_token;
    if (error || !hashed) { console.error(error); return json({ error: "server_error" }, 500); }
    const url = `${app}/dashboard.html#login=${encodeURIComponent(hashed)}`;
    await sendMail(email, "Your sign-in link: Work Style Profile",
      `<p>Click below to sign in to the Work Style Profile dashboard. The link works once and expires in one hour.</p>` +
      `<p style="margin:28px 0"><a href="${url}" style="background:#1d2433;color:#fff;text-decoration:none;padding:12px 22px;border-radius:8px;font-weight:600">Sign in</a></p>` +
      `<p style="color:#5b6478;font-size:13px">If you didn't ask for this, you can ignore this email.</p>`);
    return json({ ok: true });
  } catch (e) {
    console.error(e);
    return json({ error: "server_error" }, 500);
  }
});
