import { getAuth } from "./auth";

export const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
export const noServer = () => json({ error: "no-server" }, 503);
export const bad = (error: string, status = 400) => json({ error }, status);

/** The signed-in (or guest) user for this request, or null. */
export async function currentUserId(req: Request): Promise<string | null> {
  const auth = getAuth();
  if (!auth) return null;
  const s = await auth.api.getSession({ headers: req.headers });
  return s?.user.id ?? null;
}

/** Reads a JSON body of at most `max` bytes. */
export async function readJson(req: Request, max = 64_000): Promise<unknown> {
  const text = await req.text();
  if (text.length > max) throw new Error("too-large");
  return JSON.parse(text);
}
