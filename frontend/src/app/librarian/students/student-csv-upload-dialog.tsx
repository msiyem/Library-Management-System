"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { FileSpreadsheet, Loader2, Upload } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface StudentCsvUploadDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function StudentCsvUploadDialog({
  open,
  onOpenChange,
}: StudentCsvUploadDialogProps) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);

  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  const handleClose = (value: boolean) => {
    if (!value && !uploading) {
      setFile(null);

      if (fileRef.current) {
        fileRef.current.value = "";
      }
    }

    onOpenChange(value);
  };

  const handleImport = async () => {
    if (!file) {
      toast.error("Please select a CSV file.");
      return;
    }

    setUploading(true);

    try {
      const formData = new FormData();
      formData.append("file", file);

      /*
       * Connect your student CSV server action here.
       *
       * Example:
       *
       * const result = await importStudentsFromCsvAction(formData);
       */

      // TODO: Replace this with your actual CSV import action.
      console.log("Student CSV:", file);

      toast.success("Student CSV uploaded successfully.");

      setFile(null);

      if (fileRef.current) {
        fileRef.current.value = "";
      }

      onOpenChange(false);
      router.refresh();
    } catch (error) {
      console.error("Unexpected error while importing students:", error);

      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to import students.",
      );
    } finally {
      setUploading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="w-[calc(100%-2rem)] max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileSpreadsheet className="size-5" />
            Add Students from CSV
          </DialogTitle>

          <DialogDescription>
            Upload a CSV file containing student information.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div
            className="cursor-pointer rounded-lg border border-dashed p-6 text-center transition-colors hover:bg-muted/50"
            onClick={() => fileRef.current?.click()}
          >
            <Upload className="mx-auto mb-3 size-8 text-muted-foreground" />

            <p className="text-sm font-medium">
              {file ? file.name : "Choose a CSV file"}
            </p>

            <p className="mt-1 text-xs text-muted-foreground">
              {file
                ? `${(file.size / 1024).toFixed(1)} KB`
                : "Click to browse your files"}
            </p>
          </div>

          <input
            ref={fileRef}
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={(event) => {
              const selectedFile = event.target.files?.[0] ?? null;

              if (selectedFile && !selectedFile.name.toLowerCase().endsWith(".csv")) {
                toast.error("Please select a CSV file.");
                event.target.value = "";
                return;
              }

              setFile(selectedFile);
            }}
          />
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => handleClose(false)}
            disabled={uploading}
          >
            Cancel
          </Button>

          <Button onClick={handleImport} disabled={!file || uploading}>
            {uploading && <Loader2 className="size-4 animate-spin" />}

            {uploading ? "Importing..." : "Create Students"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
