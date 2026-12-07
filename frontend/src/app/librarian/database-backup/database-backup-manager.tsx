"use client";

import { useRef, useState } from "react";
import { Database, Download, LoaderCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

function getDownloadFilename(contentDisposition: string | null) {
  const match = contentDisposition?.match(/filename="?([^";]+)"?/i);
  return match?.[1] || "iict_library_backup.sql.gz";
}

export function DatabaseBackupManager() {
  const [creating, setCreating] = useState(false);
  const requestInProgress = useRef(false);

  const createAndDownloadBackup = async () => {
    if (requestInProgress.current) return;
    requestInProgress.current = true;
    setCreating(true);

    try {
      const response = await fetch("/librarian/database-backup/download", {
        method: "POST",
        cache: "no-store",
        headers: { Accept: "application/gzip, application/json" },
      });

      if (!response.ok) {
        const payload = await response.json().catch(() => null);
        throw new Error(payload?.message || "The database backup could not be generated.");
      }

      const backupBlob = await response.blob();
      if (!backupBlob.size) throw new Error("The generated backup file was empty.");

      const downloadUrl = URL.createObjectURL(backupBlob);
      const link = document.createElement("a");
      link.href = downloadUrl;
      link.download = getDownloadFilename(response.headers.get("content-disposition"));
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 60_000);
      toast.success("Backup download started. Save the file on your computer.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "The database backup could not be downloaded.");
    } finally {
      requestInProgress.current = false;
      setCreating(false);
    }
  };

  return (
    <section className="rounded-xl border bg-card p-5 sm:p-6">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-4">
          <div className="rounded-lg bg-primary/10 p-2.5 text-primary"><Database className="size-5" /></div>
          <div className="space-y-2">
            <h2 className="font-semibold">Full database backup</h2>
            <p className="max-w-2xl text-sm text-muted-foreground">
              Generate a compressed export of the configured database, including its schema, records, indexes, routines, events, and triggers.
            </p>
            <p className="text-sm text-muted-foreground">
              The backup downloads directly to your computer. The temporary server file is removed after the download; this page does not keep backup history.
            </p>
          </div>
        </div>
        <Button onClick={() => void createAndDownloadBackup()} disabled={creating} className="shrink-0">
          {creating ? <><LoaderCircle className="mr-2 size-4 animate-spin" />Generating and downloading...</> : <><Download className="mr-2 size-4" />Create Backup</>}
        </Button>
      </div>
      {creating && <p role="status" className="mt-5 text-sm text-muted-foreground">The database is being exported and compressed. Keep this page open until the download begins.</p>}
    </section>
  );
}
