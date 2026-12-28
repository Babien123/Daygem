import type { Metadata } from "next";
import { LeagueLight } from "@/components/console/YouTabs";
import { ReportView } from "@/views/ReportView";

export const metadata: Metadata = { title: "Weekly report" };

export default async function ReportPage({ searchParams }: { searchParams?: Promise<{ week?: string }> }) {
  const { week } = (await searchParams) ?? {};
  const n = Number(week);
  return (
    <div className="page you wide">
      <LeagueLight />
      <ReportView week={Number.isInteger(n) && n > 0 ? n : undefined} />
    </div>
  );
}
