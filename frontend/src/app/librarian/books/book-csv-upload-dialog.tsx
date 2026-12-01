"use client";

import { useRef, useState } from "react";
import { Loader2, Upload, FileSpreadsheet, X } from "lucide-react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { importBooksFromFileAction } from "./actions";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface BookCsvUploadDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function BookCsvUploadDialog({
  open,
  onOpenChange,
}: BookCsvUploadDialogProps) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);

  const [file, setFile] = useState<File | null>(null);
  const [creating, setCreating] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];

    if (!selectedFile) return;

    if (!/\.(csv|xlsx|xls)$/i.test(selectedFile.name)) {
      toast.error("Please select a CSV or Excel file (.csv, .xlsx, .xls).");
      e.target.value = "";
      return;
    }

    setFile(selectedFile);
  };

  const removeFile = () => {
    setFile(null);

    if (fileRef.current) {
      fileRef.current.value = "";
    }
  };

  const handleCreateBooks = async () => {
    if (!file) {
      toast.error("Please select a CSV or Excel file.");
      return;
    }

    setCreating(true);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const result = await importBooksFromFileAction(formData);
      if (!result.success || !result.data) {
        toast.error(result.message || "Failed to import books.");
        return;
      }
      const { imported, created, merged, matched, copiesCreated, copiesWithoutAccession, failed, errors } = result.data;
      if (failed) {
        const firstErrors = errors.slice(0, 3).map((item) => `Row ${item.row}: ${item.message}`).join(" ");
        toast.warning(`Processed ${imported} rows: ${created} created, ${merged} merged, ${matched} matched, ${copiesCreated} copies created (${copiesWithoutAccession} without accession); ${failed} failed. ${firstErrors}`);
      } else {
        toast.success(`Processed ${imported} rows: ${created} created, ${merged} merged, ${matched} matched, ${copiesCreated} copies created (${copiesWithoutAccession} without accession).`);
      }

      removeFile();
      onOpenChange(false);
      router.refresh();
    } catch (error) {
      console.error("CSV upload failed:", error);

      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to upload CSV file.",
      );
    } finally {
      setCreating(false);
    }
  };

  const handleOpenChange = (value: boolean) => {
    if (!value && !creating) {
      removeFile();
    }

    onOpenChange(value);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="w-[calc(100%-2rem)] max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileSpreadsheet className="size-5" />
            Add Books from CSV or Excel
          </DialogTitle>

          <DialogDescription>
            Supports one row per copy (accession optional) or one row per title with total_copies and available_copies. Repeated bibliographic rows are grouped under the same book.
          </DialogDescription>
        </DialogHeader>

        <div className="py-4">
          <input
            ref={fileRef}
            type="file"
            accept=".csv,.xlsx,.xls,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
            className="hidden"
            onChange={handleFileChange}
          />

          {!file ? (
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="flex w-full flex-col items-center justify-center rounded-lg border-2 border-dashed p-8 text-center transition-colors hover:bg-muted/50"
            >
              <div className="mb-3 flex size-12 items-center justify-center rounded-full bg-muted">
                <Upload className="size-5 text-muted-foreground" />
              </div>

              <p className="text-sm font-medium">
                Click to upload CSV or Excel file
              </p>

              <p className="mt-1 text-xs text-muted-foreground">
                .csv, .xlsx, and .xls files are supported (10 MB maximum)
              </p>
            </button>
          ) : (
            <div className="flex items-center justify-between rounded-lg border bg-muted/40 p-4">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-md bg-background">
                  <FileSpreadsheet className="size-5" />
                </div>

                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">
                    {file.name}
                  </p>

                  <p className="text-xs text-muted-foreground">
                    {(file.size / 1024).toFixed(1)} KB
                  </p>
                </div>
              </div>

              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-8 shrink-0"
                onClick={removeFile}
                disabled={creating}
              >
                <X className="size-4" />
              </Button>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => handleOpenChange(false)}
            disabled={creating}
          >
            Cancel
          </Button>

          <Button
            type="button"
            onClick={handleCreateBooks}
            disabled={!file || creating}
          >
            {creating && (
              <Loader2 className="mr-2 size-4 animate-spin" />
            )}

            {creating ? "Creating..." : "Create Books"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
