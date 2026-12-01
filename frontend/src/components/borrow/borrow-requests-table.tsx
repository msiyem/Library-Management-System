import { StatusBadge } from "@/components/shared/status-badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatDate } from "@/lib/utils";
import type { BorrowRequestResponse } from "@/types/borrow-request";

export function BorrowRequestsTable({ requests }: { requests: BorrowRequestResponse[] }) {
  if (requests.length === 0) {
    return <div className="rounded-xl border border-dashed p-12 text-center text-sm text-muted-foreground">No borrow requests found.</div>;
  }
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      <Table>
        <TableHeader><TableRow><TableHead>Book</TableHead><TableHead>Status</TableHead><TableHead>Requested</TableHead><TableHead>Borrowing</TableHead></TableRow></TableHeader>
        <TableBody>
          {requests.map((request) => (
            <TableRow key={request.id}>
              <TableCell className="font-medium">{request.bookTitle}</TableCell>
              <TableCell><StatusBadge status={request.status} /></TableCell>
              <TableCell className="text-muted-foreground">{formatDate(request.requestedAt)}</TableCell>
              <TableCell className="text-muted-foreground">
                {request.status === "pending" ? "Waiting for librarian approval" : request.status === "cancelled" ? <span>Request cancelled{request.rejectionReason ? <span className="mt-1 block text-xs">{request.rejectionReason}</span> : null}</span> : request.status === "rejected" ? <span>Request rejected{request.rejectionReason ? <span className="mt-1 block text-xs">Reason: {request.rejectionReason}</span> : null}</span> : request.issueDate ? `Book Borrowed · ${formatDate(request.issueDate)}${request.dueDate ? ` · Due ${formatDate(request.dueDate)}` : ""}` : "Book Borrowed"}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
