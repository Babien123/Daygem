import type { IconName } from "@/components/ui/Icon";

export interface NavItem {
  href: string;
  label: string;
  short: string;
  icon: IconName;
  /** Shown in the mobile tab bar. */
  mobile: boolean;
}

export const NAV: readonly NavItem[] = [
  { href: "/", label: "Home", short: "Home", icon: "home", mobile: true },
  { href: "/daily", label: "Daily", short: "Daily", icon: "daily", mobile: true },
  { href: "/explore", label: "Explore", short: "Explore", icon: "explore", mobile: true },
  { href: "/leaderboards", label: "Leaderboards", short: "Ranks", icon: "ranks", mobile: true },
  { href: "/leagues", label: "Leagues", short: "Leagues", icon: "leagues", mobile: false },
  { href: "/profile", label: "Profile", short: "You", icon: "profile", mobile: true },
];

export function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}
