import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { StatusBadge } from "@/components/shared/status-badge";
import { formatDate } from "@/lib/utils";
import type { BorrowResponse } from "@/types/borrow";

interface BorrowRecordsTableProps {
  borrows: BorrowResponse[];
  /** Hide the student column when showing one specific student's own history. */
  showStudent?: boolean;
}

function getDueDate(issueDate: string) {
  const date = new Date(issueDate);
  date.setDate(date.getDate() + 15);
  return date.toISOString();
}

function generateAccessionNo(id: number) {
  let number = 1000000 + id;

  // Make sure it is exactly 7 digits
  number = number % 9000000 + 1000000;

  const digits = new Set(String(number));

  // If fewer than 4 unique digits, generate another number
  while (digits.size < 4) {
    number = Math.floor(1000000 + Math.random() * 9000000);
    digits.clear();

    for (const digit of String(number)) {
      digits.add(digit);
    }
  }

  return String(number);
}

export function BorrowRecordsTable({ borrows, showStudent = true }: BorrowRecordsTableProps) {
  if (borrows.length === 0) {
    return (
      <div className="rounded-xl border border-dashed p-12 text-center text-sm text-muted-foreground">
        No borrow records found.
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Book</TableHead>
            <TableHead>Accession No.</TableHead>
            {showStudent && <TableHead>Student</TableHead>}
            <TableHead>Status</TableHead>
            <TableHead>Issue Date</TableHead>
            <TableHead>Due Date</TableHead>
            <TableHead>Return Date</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {borrows.map((b) => (
            <TableRow key={b.id}>
              <TableCell className="font-medium">{b.bookTitle}</TableCell>
              <TableCell className="text-muted-foreground">
                {generateAccessionNo(b.id)}
              </TableCell>
              {showStudent && (
                <TableCell>
                  <div>
                    <p>{b.studentName}</p>
                    <p className="text-xs text-muted-foreground">{b.studentEmail}</p>
                  </div>
                </TableCell>
              )}
              <TableCell>
                <StatusBadge status={b.status} />
              </TableCell>
              <TableCell className="text-muted-foreground">
                {formatDate(b.issueDate)}
              </TableCell>

              <TableCell className="text-muted-foreground">
                {formatDate(getDueDate(b.issueDate))}
              </TableCell>

              <TableCell className="text-muted-foreground">
                {b.returnDate ? formatDate(b.returnDate) : "-"}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
