import type { Metadata } from "next";
import { PageHeader } from "@/components/shared/page-header";
import { ReportView } from "./report-view";

export const metadata: Metadata = { title: "Reports" };

export default function LibrarianReportsPage() {
  return (
    <div className="space-y-6">
      <PageHeader title="Reports" description="Generate basic operational reports." />
      <ReportView />
    </div>
  );
}
