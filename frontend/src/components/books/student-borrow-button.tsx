"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, BookPlus, CalendarDays, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { borrowBookAction } from "@/app/student/actions";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatDate, todayIsoDate } from "@/lib/utils";

interface StudentBorrowButtonProps {
  bookId: number;
  title: string;
  availableCopies: number;
}

export function StudentBorrowButton({ bookId, title, availableCopies }: StudentBorrowButtonProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [isBorrowing, setIsBorrowing] = useState(false);
  const unavailable = availableCopies <= 0;
  const issueDate = todayIsoDate();
  const deadline = new Date(`${issueDate}T00:00:00Z`);
  deadline.setUTCDate(deadline.getUTCDate() + 15);

  const handleBorrow = async () => {
    setIsBorrowing(true);
    try {
      const result = await borrowBookAction(bookId);
      if (!result.success) {
        toast.error(result.message || "Unable to borrow this book.");
        return;
      }

      toast.success(`"${title}" has been added to your borrowed books.`);
      setOpen(false);
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to borrow this book.");
    } finally {
      setIsBorrowing(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!isBorrowing) setOpen(nextOpen);
      }}
    >
      <Button className="w-full" size="sm" onClick={() => setOpen(true)} disabled={unavailable}>
        <BookPlus />
        {unavailable ? "Unavailable" : "Borrow Book"}
      </Button>

      <DialogContent>
        <DialogHeader>
          <DialogTitle>Confirm book borrowing</DialogTitle>
          <DialogDescription>Review the loan details before confirming.</DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="rounded-lg border bg-muted/40 p-3">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Book</p>
            <p className="mt-1 font-semibold">{title}</p>
          </div>

          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-lg border p-3">
              <p className="flex items-center gap-1.5 text-muted-foreground">
                <CalendarDays className="size-4" /> Issue date
              </p>
              <p className="mt-1 font-medium">{formatDate(issueDate)}</p>
            </div>
            <div className="rounded-lg border p-3">
              <p className="flex items-center gap-1.5 text-muted-foreground">
                <CalendarDays className="size-4" /> Return by
              </p>
              <p className="mt-1 font-medium">{formatDate(deadline.toISOString())}</p>
            </div>
          </div>

          <div className="flex gap-3 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-950 dark:text-amber-100">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" />
            <p>Books returned after the deadline are charged a fine of ৳5 for each late day.</p>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)} disabled={isBorrowing}>
            Cancel
          </Button>
          <Button onClick={handleBorrow} disabled={isBorrowing}>
            {isBorrowing ? <Loader2 className="animate-spin" /> : <BookPlus />}
            {isBorrowing ? "Borrowing..." : "Confirm Borrow"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
