"use client";

import { useState } from "react";
import { Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { StudentCsvUploadDialog } from "./student-csv-upload-dialog";

export function StudentCsvUploadButton() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button className="gap-1.5" onClick={() => setOpen(true)}>
        <Plus className="size-4" />
        Add Students from CSV
      </Button>

      <StudentCsvUploadDialog
        open={open}
        onOpenChange={setOpen}
      />
    </>
  );
}
