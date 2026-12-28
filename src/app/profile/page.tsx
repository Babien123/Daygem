import type { Metadata } from "next";
import { ProfilePageView } from "@/views/ProfilePageView";

export const metadata: Metadata = { title: "Profile" };

export default function ProfilePage() {
  return <ProfilePageView />;
}
