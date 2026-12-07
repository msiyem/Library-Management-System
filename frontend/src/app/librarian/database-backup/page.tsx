import type { Metadata } from "next";
import { PageHeader } from "@/components/shared/page-header";
import { getDatabaseBackupsAction } from "./actions";
import { DatabaseBackupManager } from "./database-backup-manager";

export const metadata: Metadata = { title: "Database Backup" };

export default async function DatabaseBackupPage() {
  const result = await getDatabaseBackupsAction();
  return (
    <div className="space-y-6">
      <PageHeader title="Database Backup" description="Create and manage full backups of the library management database." />
      <DatabaseBackupManager initialData={result.success ? result.data : null} initialError={result.success ? null : result.message || "Could not load backup history."} />
    </div>
  );
}
