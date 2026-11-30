"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2, Undo2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatDate } from "@/lib/utils";
import { returnBookAction } from "./actions";
import type { BorrowResponse } from "@/types/borrow";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";

export function BorrowDeskTable({ borrows }: { borrows: BorrowResponse[] }) {
  const router = useRouter();
  const [returningId, setReturningId] = useState<number | null>(null);
  const [returnTarget, setReturnTarget] = useState<BorrowResponse | null>(null);

  const handleReturn = async (transaction: BorrowResponse) => {
    setReturningId(transaction.id);
    try {
      const result = await returnBookAction(transaction.id);
      if (result.success) {
        toast.success(`"${transaction.bookTitle}" returned successfully.`);
        router.refresh();
      } else {
        toast.error(result.message || "Failed to return book.");
      }
    } catch (error) {
      console.error("Unexpected error while returning book:", error);
      toast.error(error instanceof Error ? error.message : "Something went wrong. Please try again.");
    } finally {
      setReturningId(null);
    }
  };

  if (borrows.length === 0) {
    return (
      <div className="rounded-xl border border-dashed p-12 text-center text-sm text-muted-foreground">
        No books are currently checked out.
      </div>
    );
  }

  return (
    <>
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Book</TableHead>
            <TableHead>Student</TableHead>
            <TableHead>Accession No.</TableHead>
            <TableHead>Due Date</TableHead>
            <TableHead>Issue Date</TableHead>
            <TableHead className="text-right">Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {borrows.map((b) => (
            <TableRow key={b.id}>
              <TableCell className="font-medium">{b.bookTitle}</TableCell>
              <TableCell>
                <div>
                  <p>{b.studentName}</p>
                  <p className="text-xs text-muted-foreground">{b.studentEmail}</p>
                </div>
              </TableCell>
              <TableCell>{b.accessionNumber || "Legacy transaction — copy not recorded"}</TableCell>
              <TableCell className="text-muted-foreground">{formatDate(b.dueDate)}</TableCell>
              <TableCell className="text-muted-foreground">{formatDate(b.issueDate)}</TableCell>
              <TableCell className="text-right">
                <Button size="sm" className="gap-1" onClick={() => setReturnTarget(b)} disabled={returningId === b.id}>
                  {returningId === b.id ? <Loader2 className="size-3.5 animate-spin" /> : <Undo2 className="size-3.5" />}
                  Return
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
      <ConfirmDialog open={!!returnTarget} onOpenChange={(open) => !open && setReturnTarget(null)} onConfirm={async () => { if (returnTarget) await handleReturn(returnTarget); setReturnTarget(null); }} loading={returningId !== null} title="Confirm book return" description={`Return ${returnTarget?.bookTitle} (${returnTarget?.accessionNumber || "legacy copy not recorded"}) from ${returnTarget?.studentName}? Due date: ${returnTarget?.dueDate ? formatDate(returnTarget.dueDate) : "not recorded"}.`} confirmLabel="Confirm return" />
    </>
  );
}
