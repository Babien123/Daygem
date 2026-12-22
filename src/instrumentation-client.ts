import { trackPage } from "@/platform/visits";

/** Next.js runs this file once per page load, before the page starts, and calls the hook on every navigation. */
trackPage(window.location.href, true);

export function onRouterTransitionStart(url: string) {
  trackPage(url);
}
