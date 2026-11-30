"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { FileSpreadsheet, Loader2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { importStudentsFromExcel, type StudentImportSummary } from "./actions";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function StudentExcelUploadDialog({ open, onOpenChange }: Props) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [summary, setSummary] = useState<StudentImportSummary | null>(null);
  const [error, setError] = useState("");

  const close = (nextOpen: boolean) => {
    if (!nextOpen && !uploading) {
      setFile(null);
      setSummary(null);
      setError("");
      if (fileRef.current) fileRef.current.value = "";
    }
    onOpenChange(nextOpen);
  };

  const importFile = async () => {
    if (!file) return;
    setUploading(true);
    setError("");
    setSummary(null);
    const formData = new FormData();
    formData.append("file", file);
    try {
      const result = await importStudentsFromExcel(formData);
      if (!result.success || !result.data) {
        setError(result.message || "The workbook could not be imported.");
        return;
      }
      setSummary(result.data);
      if (result.data.successful > 0) router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The workbook could not be imported.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="max-h-[85vh] w-[calc(100%-2rem)] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><FileSpreadsheet className="size-5" /> Add Students from Excel</DialogTitle>
          <DialogDescription>
            Upload an .xlsx file with columns in this order: First Name, Last Name, Email Address, Password, Registration No., Session, Dept.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <button
            type="button"
            className="w-full cursor-pointer rounded-lg border border-dashed p-6 text-center transition-colors hover:bg-muted/50"
            onClick={() => fileRef.current?.click()}
            disabled={uploading}
          >
            <Upload className="mx-auto mb-3 size-8 text-muted-foreground" />
            <span className="block text-sm font-medium">{file ? file.name : "Choose an .xlsx file"}</span>
            <span className="mt-1 block text-xs text-muted-foreground">{file ? `${(file.size / 1024).toFixed(1)} KB` : "Maximum file size: 10 MB"}</span>
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            className="hidden"
            onChange={(event) => {
              const selected = event.target.files?.[0] ?? null;
              if (selected && !selected.name.toLowerCase().endsWith(".xlsx")) {
                setError("Please choose an .xlsx workbook.");
                event.target.value = "";
                return;
              }
              setFile(selected);
              setSummary(null);
              setError("");
            }}
          />

          {uploading && <div className="space-y-2" role="status"><Progress value={50} /><p className="text-sm text-muted-foreground">Uploading workbook and registering students…</p></div>}
          {error && <p className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive" role="alert">{error}</p>}

          {summary && (
            <section className="space-y-3 rounded-lg border p-4" aria-live="polite">
              <h3 className="font-semibold">Import summary</h3>
              <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
                <div><dt className="text-muted-foreground">Total records</dt><dd className="font-medium">{summary.totalRecords}</dd></div>
                <div><dt className="text-muted-foreground">Registered</dt><dd className="font-medium text-green-700">{summary.successful}</dd></div>
                <div><dt className="text-muted-foreground">Failed</dt><dd className="font-medium">{summary.failed}</dd></div>
                <div><dt className="text-muted-foreground">Duplicates</dt><dd className="font-medium">{summary.duplicate}</dd></div>
              </dl>
              {summary.validationErrors.length > 0 && (
                <div className="max-h-52 space-y-2 overflow-y-auto border-t pt-3 text-sm">
                  <p className="font-medium">Rows needing attention</p>
                  {summary.validationErrors.map((entry) => <p key={entry.row}><span className="font-medium">Excel row {entry.row}:</span> {entry.errors.join(" ")}</p>)}
                </div>
              )}
              {summary.totalRecords === 0 && <p className="text-sm text-muted-foreground">No student records were found below the header row.</p>}
            </section>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => close(false)} disabled={uploading}>{summary || error ? "Finish" : "Cancel"}</Button>
          {!summary && <Button onClick={importFile} disabled={!file || uploading}>
            {uploading && <Loader2 className="size-4 animate-spin" />}
            {uploading ? "Importing…" : "Import Students"}
          </Button>}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
