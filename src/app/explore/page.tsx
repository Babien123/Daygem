import type { Metadata } from "next";
import { canonical } from "@/platform/seo";
import { ExplorePageView } from "@/views/ExplorePageView";

export const metadata: Metadata = {
  title: "All Games: Free Online Mini Games",
  description: "Browse every game on Daygem: geography, memory, reaction, logic, words, numbers, music and more. Free in your browser, no sign-up.",
  ...canonical("/explore"),
};

/** Static: the address is read in the browser, so the page is there at once (see fromQuery). */
export default function ExplorePage() {
  return <ExplorePageView />;
}
