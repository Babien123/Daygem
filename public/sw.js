/*
 * Daygem's service worker. It only shows the daily reminder and opens the site when it is tapped.
 * It never touches page loads, so it can't serve an old version of the site.
 */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    /* show the plain reminder */
  }
  // Browsers require a visible notification for every push, so there is always a fallback text.
  event.waitUntil(
    self.registration.showNotification(data.title || "Today's games are out", {
      body: data.body || "New until midnight.",
      icon: "/icons/icon-192.png",
      badge: "/icons/badge-96.png",
      tag: "daily",
      data: { url: data.url || "/" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = new URL(event.notification.data?.url || "/", self.location.origin).href;
  event.waitUntil(
    (async () => {
      const open = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      // Reuse an open Daygem window, but never throw someone out of a running game.
      const page = open.find((c) => !new URL(c.url).pathname.startsWith("/play/"));
      if (!page) return self.clients.openWindow(url);
      await page.focus().catch(() => undefined);
      // A window this worker doesn't control yet can't be steered; it is in front, which is enough.
      return page.navigate(url).catch(() => undefined);
    })(),
  );
});
