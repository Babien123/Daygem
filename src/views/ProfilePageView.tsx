"use client";

import { YouLinks, YouTabs } from "@/components/console/YouTabs";
import { ProfileView } from "@/components/platform/ProfileView";

export function ProfilePageView() {
  return (
    <div className="page you">
      <YouTabs />
      <ProfileView />
      <YouLinks />
    </div>
  );
}
