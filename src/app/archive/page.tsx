import type { Metadata } from "next";
import { ArchiveView } from "@/views/ArchiveView";

export const metadata: Metadata = { title: "Archive" };

export default function ArchivePage() {
  return (
    <div className="page">
      <ArchiveView />
    </div>
  );
}
