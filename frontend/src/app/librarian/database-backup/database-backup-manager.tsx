"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Database, Download, RefreshCw, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import type { DatabaseBackup, DatabaseBackupHistory } from "./actions";
import { createDatabaseBackupAction, deleteDatabaseBackupAction, getDatabaseBackupsAction } from "./actions";

function formatBytes(size: number) {
  if (!size) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  const index = Math.min(Math.floor(Math.log(size) / Math.log(1024)), units.length - 1);
  return `${(size / 1024 ** index).toFixed(index === 0 ? 0 : 1)} ${units[index]}`;
}

function formatDate(value: string | null) {
  if (!value) return "—";
  const normalized = value.includes("T") ? value : value.replace(" ", "T");
  const date = new Date(normalized);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString("en-BD", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Dhaka" });
}

function StatusPill({ status }: { status: DatabaseBackup["status"] }) {
  const styles = {
    success: "bg-emerald-100 text-emerald-800",
    failed: "bg-red-100 text-red-800",
    running: "bg-blue-100 text-blue-800",
    deleting: "bg-amber-100 text-amber-800",
  };
  const labels = { success: "Successful", failed: "Failed", running: "In progress", deleting: "Deleting" };
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${styles[status]}`}>{labels[status]}</span>;
}

export function DatabaseBackupManager({ initialData, initialError }: { initialData: DatabaseBackupHistory | null; initialError: string | null }) {
  const [data, setData] = useState(initialData);
  const [error, setError] = useState(initialError);
  const [creating, setCreating] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [createConfirmationOpen, setCreateConfirmationOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<DatabaseBackup | null>(null);
  const [deleting, setDeleting] = useState(false);

  const refresh = async () => {
    setRefreshing(true);
    const result = await getDatabaseBackupsAction();
    setRefreshing(false);
    if (!result.success || !result.data) {
      setError(result.message || "Could not refresh backup history.");
      return false;
    }
    setData(result.data);
    setError(null);
    return true;
  };

  const createBackup = async () => {
    setCreateConfirmationOpen(false);
    setCreating(true);
    const result = await createDatabaseBackupAction();
    setCreating(false);
    if (!result.success) {
      toast.error(result.message || "Backup creation failed.");
      await refresh();
      return;
    }
    toast.success("Database backup completed successfully.");
    await refresh();
  };

  const deleteBackup = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    const result = await deleteDatabaseBackupAction(deleteTarget.id);
    setDeleting(false);
    if (!result.success) {
      toast.error(result.message || "Could not delete the backup.");
      return;
    }
    toast.success(result.message || "Backup deleted.");
    setDeleteTarget(null);
    await refresh();
  };

  return <div className="space-y-6">
    <section className="rounded-xl border bg-card p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3"><div className="rounded-lg bg-primary/10 p-2 text-primary"><Database className="size-5" /></div><div><h2 className="font-semibold">Full database backup</h2><p className="mt-1 text-sm text-muted-foreground">Creates a compressed backup containing the database schema, records, indexes, triggers, routines, and events.</p></div></div>
        <Button onClick={() => setCreateConfirmationOpen(true)} disabled={creating || refreshing} className="shrink-0">{creating ? <><RefreshCw className="mr-2 size-4 animate-spin" />Creating backup...</> : "Create Backup"}</Button>
      </div>
      {creating && <p role="status" className="mt-4 text-sm text-muted-foreground">The database is being exported and compressed. This may take a while for larger databases.</p>}
    </section>

    {data && <section className="grid gap-3 sm:grid-cols-3">
      <SummaryCard label="Database" value={data.databaseName} />
      <SummaryCard label="Latest successful backup" value={formatDate(data.summary.latestSuccessfulAt)} />
      <SummaryCard label="Available backups" value={`${data.summary.totalBackups} · ${formatBytes(data.summary.totalBytes)} total`} />
    </section>}

    <section className="space-y-4 rounded-xl border bg-card p-5">
      <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-lg font-semibold">Backup history</h2><p className="text-sm text-muted-foreground">Successful backup files are stored privately on the backend server.</p></div><Button variant="outline" size="sm" onClick={() => void refresh()} disabled={refreshing || creating}>{refreshing ? "Refreshing..." : "Refresh"}</Button></div>
      {error && <div role="alert" className="rounded-md border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">{error}</div>}
      {!data && !error && <p className="py-8 text-center text-sm text-muted-foreground">Loading backup history...</p>}
      {data && data.backups.length === 0 && <div className="rounded-lg border border-dashed py-12 text-center text-sm text-muted-foreground">No backups yet. Create a backup to get started.</div>}
      {data && data.backups.length > 0 && <div className="overflow-x-auto rounded-lg border"><table className="w-full text-left text-sm"><thead className="bg-muted/50"><tr>{["Backup file", "Created at", "File size", "Status", "Actions"].map((label) => <th key={label} className="px-4 py-3 font-medium">{label}</th>)}</tr></thead><tbody>{data.backups.map((backup) => <tr key={backup.id} className="border-t"><td className="max-w-72 px-4 py-3"><span className="break-all font-mono text-xs">{backup.filename || (backup.status === "failed" ? "Backup attempt" : "—")}</span>{backup.failureMessage && <p className="mt-1 max-w-sm text-xs text-destructive">{backup.failureMessage}</p>}</td><td className="whitespace-nowrap px-4 py-3">{formatDate(backup.finishedAt || backup.createdAt)}</td><td className="whitespace-nowrap px-4 py-3">{backup.status === "success" ? formatBytes(backup.fileSize) : "—"}</td><td className="px-4 py-3"><StatusPill status={backup.status} /></td><td className="px-4 py-3"><div className="flex items-center gap-2">{backup.status === "success" && <Button asChild variant="outline" size="sm"><Link href={`/librarian/database-backup/${backup.id}/download`}><Download className="mr-1.5 size-4" />Download</Link></Button>}<Button variant="ghost" size="icon" className="size-8 text-destructive hover:text-destructive" title="Delete backup" aria-label={`Delete backup ${backup.filename || backup.id}`} disabled={backup.status === "running" || backup.status === "deleting"} onClick={() => setDeleteTarget(backup)}><Trash2 className="size-4" /></Button></div></td></tr>)}</tbody></table></div>}
    </section>

    <ConfirmDialog open={createConfirmationOpen} onOpenChange={setCreateConfirmationOpen} onConfirm={() => void createBackup()} title="Create full database backup?" description="The complete configured LMS database will be exported to a private compressed backup file. This may take several minutes." confirmLabel="Create Backup" loading={creating} />
    <ConfirmDialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)} onConfirm={() => void deleteBackup()} title="Delete this backup?" description={`This permanently deletes ${deleteTarget?.filename || "the failed backup record"} from private backup storage. This cannot be undone.`} confirmLabel="Delete backup" loading={deleting} variant="destructive" />
  </div>;
}

function SummaryCard({ label, value }: { label: string; value: string }) {
  return <div className="rounded-xl border bg-card p-4"><p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</p><p className="mt-2 break-words text-lg font-semibold">{value}</p></div>;
}
