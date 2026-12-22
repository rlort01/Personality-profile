// Sends email through Resend. Secrets: RESEND_API_KEY, MAIL_FROM (e.g. "Motion PMG <profile@motionpmg.com>"), MAIL_REPLY_TO (optional).
export const esc = (s: unknown) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

export function wrap(inner: string) {
  return `<div style="font-family:-apple-system,Segoe UI,Roboto,Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;color:#1d2433;font-size:15px;line-height:1.55">
${inner}
<p style="color:#8a93a6;font-size:12px;margin-top:32px">Motion PMG</p></div>`;
}

export async function sendMail(to: string, subject: string, html: string, replyTo?: string) {
  const key = Deno.env.get("RESEND_API_KEY");
  if (!key) throw new Error("mail_not_configured");
  const from = Deno.env.get("MAIL_FROM") ?? "Motion PMG <profile@motionpmg.com>";
  const reply = replyTo || Deno.env.get("MAIL_REPLY_TO") || undefined;
  const send = () => fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from, to: [to], subject, html: wrap(html), ...(reply ? { reply_to: reply } : {}) }),
  });
  let r = await send();
  // Resend limits sends per second. Wait and try again instead of dropping the email.
  for (let n = 1; r.status === 429 && n <= 3; n++) {
    await r.body?.cancel();
    await new Promise((done) => setTimeout(done, n * 1000));
    r = await send();
  }
  if (!r.ok) throw new Error(`mail_failed_${r.status}: ${await r.text()}`);
  return await r.json();
}
