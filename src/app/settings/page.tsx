import type { Metadata } from "next";
import { LeagueLight } from "@/components/console/YouTabs";
import { SettingsView } from "@/views/SettingsView";

export const metadata: Metadata = { title: "Settings", description: "Sound, vibration and moving covers on Daygem." };

export default function SettingsPage() {
  return (
    <div className="page you">
      <LeagueLight />
      <SettingsView />
    </div>
  );
}
