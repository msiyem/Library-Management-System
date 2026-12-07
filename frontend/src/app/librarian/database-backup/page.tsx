import type { Metadata } from "next";
import { PageHeader } from "@/components/shared/page-header";
import { DatabaseBackupManager } from "./database-backup-manager";

export const metadata: Metadata = { title: "Database Backup" };

export default function DatabaseBackupPage() {
  return (
    <div className="space-y-6">
      <PageHeader title="Database Backup" description="Generate a full database backup and download it directly to your computer." />
      <DatabaseBackupManager />
    </div>
  );
}
