import { ADMIN_COOKIE, adminToken, isAdminToken } from "@/server/admin";

/** The admin page's sign-in form posts here. A right key sets a cookie for 30 days. */
export async function POST(req: Request) {
  if (!adminToken()) return new Response("Not found", { status: 404 });
  const form = await req.formData();
  const key = String(form.get("key") ?? "");
  const to = new URL("/admin", req.url);
  if (!isAdminToken(key)) {
    to.searchParams.set("wrong", "1");
    return Response.redirect(to, 303);
  }
  const res = Response.redirect(to, 303);
  const headers = new Headers(res.headers);
  headers.append("Set-Cookie", `${ADMIN_COOKIE}=${encodeURIComponent(key)}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${60 * 60 * 24 * 30}`);
  // Readable marker so the site header can show a shortcut back to /admin. Grants nothing by itself.
  headers.append("Set-Cookie", `daygem_admin_ui=1; Path=/; Secure; SameSite=Lax; Max-Age=${60 * 60 * 24 * 30}`);
  return new Response(null, { status: 303, headers });
}
