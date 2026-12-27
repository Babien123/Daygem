import type { Metadata } from "next";
import { LeagueLight } from "@/components/console/YouTabs";
import { canonical } from "@/platform/seo";
import { ArchiveView } from "@/views/ArchiveView";

export const metadata: Metadata = {
  title: "Archive: Play Earlier Daily Challenges",
  description: "Missed a day? Play earlier Daygem daily challenges whenever you like.",
  ...canonical("/archive"),
};

export default function ArchivePage() {
  return (
    <div className="page you wide">
      <LeagueLight />
      <ArchiveView />
    </div>
  );
}
