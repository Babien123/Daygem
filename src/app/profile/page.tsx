import type { Metadata } from "next";
import { YouLinks, YouTabs } from "@/components/console/YouTabs";
import { ProfileView } from "@/components/platform/ProfileView";

export const metadata: Metadata = { title: "Profile" };

export default function ProfilePage() {
  return (
    <div className="page you">
      <YouTabs />
      <ProfileView />
      <YouLinks />
    </div>
  );
}
