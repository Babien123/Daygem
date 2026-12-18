import { deleteAccount } from "@/server/accounts";
import { getDb } from "@/server/db/client";
import { bad, currentUserId, json, noServer, readJson } from "@/server/http";

/** GDPR: POST { confirm: "delete" } removes the account and everything stored with it. */
export async function POST(req: Request) {
  const db = getDb();
  if (!db) return noServer();
  const userId = await currentUserId(req);
  if (!userId) return bad("no-session", 401);
  let body: { confirm?: unknown };
  try {
    body = (await readJson(req, 200)) as { confirm?: unknown };
  } catch {
    return bad("bad-json");
  }
  if (body?.confirm !== "delete") return bad("not-confirmed");
  await deleteAccount(db, userId);
  const res = json({ deleted: true });
  // The session row is gone; drop the cookies too.
  for (const name of ["better-auth.session_token", "__Secure-better-auth.session_token", "better-auth.session_data", "__Secure-better-auth.session_data"]) {
    res.headers.append("Set-Cookie", `${name}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax${name.startsWith("__Secure") ? "; Secure" : ""}`);
  }
  return res;
}
