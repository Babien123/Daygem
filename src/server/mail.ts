/**
 * Sends the sign-in email through Resend's HTTP API (no SDK needed). Needs RESEND_API_KEY, and a
 * verified sending domain in Resend for MAIL_FROM (default login@daygem.app).
 */
export async function sendLoginEmail(to: string, url: string): Promise<void> {
  const key = process.env.RESEND_API_KEY;
  if (!key) throw new Error("RESEND_API_KEY is not set");
  const from = process.env.MAIL_FROM || "Daygem <login@daygem.app>";
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from, to, subject: "Your Daygem sign-in link", html: loginHtml(url), text: loginText(url) }),
  });
  if (!res.ok) throw new Error(`Resend refused the email (${res.status}): ${(await res.text()).slice(0, 200)}`);
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

export function loginText(url: string) {
  return `Open this link to sign in to Daygem and keep your scores:\n\n${url}\n\nThe link works for 15 minutes. If you didn't ask for it, you can ignore this email.`;
}

export function loginHtml(url: string) {
  const u = esc(url);
  return `<!doctype html><html><body style="margin:0;background:#111014;font-family:system-ui,-apple-system,Segoe UI,sans-serif;color:#ece9f3">
<table width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:40px 16px">
<table width="440" cellpadding="0" cellspacing="0" style="max-width:440px;background:#1a1820;border:1px solid #2c2935;border-radius:14px">
<tr><td style="padding:32px">
<div style="font-size:20px;font-weight:700;margin-bottom:16px">Daygem</div>
<p style="font-size:15px;line-height:1.5;margin:0 0 24px;color:#c9c4d6">Press the button to sign in and keep your scores, streak and leaderboard places on every device.</p>
<a href="${u}" style="display:inline-block;background:#8b6cf6;color:#fff;text-decoration:none;font-weight:600;padding:12px 22px;border-radius:9px">Sign in to Daygem</a>
<p style="font-size:12px;line-height:1.5;margin:24px 0 0;color:#8a849a">The link works for 15 minutes. If you didn't ask for it, ignore this email.</p>
</td></tr></table></td></tr></table></body></html>`;
}
