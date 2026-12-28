import type { CIconName } from "@/components/console/icons";

export interface NavItem {
  href: string;
  label: string;
  icon: CIconName;
  /** Other pages that belong to this section. */
  also: readonly string[];
}

/** The whole site in three places. League, leaderboards and the day's details all live under You. */
export const NAV: readonly NavItem[] = [
  { href: "/", label: "Home", icon: "home", also: [] },
  { href: "/explore", label: "Games", icon: "games", also: ["/categories"] },
  { href: "/profile", label: "You", icon: "you", also: ["/leagues", "/leaderboards", "/daily", "/archive", "/report", "/settings"] },
];

export function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export const inSection = (pathname: string, n: NavItem) => isActive(pathname, n.href) || n.also.some((h) => isActive(pathname, h));
