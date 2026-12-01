"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { BookPlus, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { createBorrowRequestAction } from "@/app/student/actions";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

interface StudentBorrowButtonProps {
  bookId: number;
  title: string;
  availableCopies: number;
}

export function StudentBorrowButton({ bookId, title, availableCopies }: StudentBorrowButtonProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [isRequesting, setIsRequesting] = useState(false);
  const unavailable = availableCopies <= 1;

  const handleRequest = async () => {
    setIsRequesting(true);
    try {
      const result = await createBorrowRequestAction(bookId);
      if (!result.success) {
        toast.error(result.message || "Unable to send borrow request.");
        return;
      }
      toast.success("Borrow request sent successfully. Waiting for librarian approval.");
      setOpen(false);
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to send borrow request.");
    } finally {
      setIsRequesting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(nextOpen) => !isRequesting && setOpen(nextOpen)}>
      <Button className="w-full" size="sm" onClick={() => setOpen(true)} disabled={unavailable}>
        <BookPlus />
        {unavailable ? (availableCopies === 1 ? "Reserved copy" : "Unavailable") : "Borrow Request"}
      </Button>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Send borrow request</DialogTitle>
          <DialogDescription>Your request will be sent to a librarian for approval.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="rounded-lg border bg-muted/40 p-3">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Book</p>
            <p className="mt-1 font-semibold">{title}</p>
          </div>
          <p className="rounded-lg border bg-muted/40 p-3 text-sm text-muted-foreground">
            Once approved, the book will automatically appear in your borrowed books. No further action is required.
          </p>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)} disabled={isRequesting}>Cancel</Button>
          <Button onClick={handleRequest} disabled={isRequesting}>
            {isRequesting ? <Loader2 className="animate-spin" /> : <BookPlus />}
            {isRequesting ? "Sending..." : "Send Request"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
