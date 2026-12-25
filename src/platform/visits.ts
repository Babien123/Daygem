/**
 * Visitor counting, the browser half. Sends which page was opened and when a game starts and ends.
 * Nothing is stored on the device (no cookie, no local storage) and nothing identifies the player:
 * the server works out phone or computer from the request itself (see server/visits.ts).
 *
 * Page views come from src/instrumentation-client.ts, so no page or layout has to know about this.
 */
const ON = process.env.NEXT_PUBLIC_SERVER_SYNC === "1";

let lastPath: string | null = null;

function send(body: Record<string, string | undefined>) {
  try {
    const data = JSON.stringify(body);
    // A beacon survives the page closing, and never delays anything the player is waiting for.
    if (navigator.sendBeacon?.("/api/visit", new Blob([data], { type: "application/json" }))) return;
    void fetch("/api/visit", { method: "POST", body: data, headers: { "Content-Type": "application/json" }, keepalive: true }).catch(() => null);
  } catch {
    /* counting must never break the site */
  }
}

/** A page was opened. The same path twice in a row (a hash link, a changed ?query) counts once. */
export function trackPage(url: string, first = false): void {
  if (!ON) return;
  try {
    const { pathname } = new URL(url, window.location.href);
    if (pathname === lastPath) return;
    lastPath = pathname;
    if (pathname.startsWith("/admin")) return;
    if (!first) return send({ kind: "view", path: pathname });
    const from = document.referrer ? new URL(document.referrer).hostname : "";
    send({
      kind: "view",
      path: pathname,
      from: from && from !== window.location.hostname ? from : undefined,
      campaign: new URLSearchParams(window.location.search).get("utm_source") ?? undefined,
    });
  } catch {
    /* ignore */
  }
}

/** A run of a game started (Play was pressed) or was played to the end. */
export function trackGame(kind: "start" | "finish", gameId: string): void {
  if (ON) send({ kind, path: `/play/${gameId}` });
}
