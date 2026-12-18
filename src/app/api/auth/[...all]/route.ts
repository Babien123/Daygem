import { getAuth } from "@/server/auth";
import { noServer } from "@/server/http";

async function handle(req: Request) {
  const auth = getAuth();
  if (!auth) return noServer();
  return auth.handler(req);
}

export const GET = handle;
export const POST = handle;
