import type { Metadata } from "next";
import { ProfileView } from "@/components/platform/ProfileView";

export const metadata: Metadata = { title: "Profile" };

export default function ProfilePage() {
  return (
    <div className="page">
      <ProfileView />
    </div>
  );
}
