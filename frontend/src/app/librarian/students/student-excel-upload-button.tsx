"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StudentExcelUploadDialog } from "./student-excel-upload-dialog";

export function StudentExcelUploadButton() {
  const [open, setOpen] = useState(false);
  return <>
    <Button className="gap-1.5" onClick={() => setOpen(true)}><Plus className="size-4" /> Add Students from Excel</Button>
    <StudentExcelUploadDialog open={open} onOpenChange={setOpen} />
  </>;
}
