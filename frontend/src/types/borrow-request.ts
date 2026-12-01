export type BorrowRequestStatus = "pending" | "accepted" | "rejected" | "cancelled";

export interface BorrowRequestResponse {
  id: number;
  status: BorrowRequestStatus;
  requestedAt: string;
  approvedAt?: string | null;
  borrowTransactionId?: number | null;
  bookCopyId?: number | null;
  accessionNumber?: string | null;
  bookId: number;
  bookTitle: string;
  bookIsbn: string;
  bookCover?: string | null;
  studentId: number;
  studentName: string;
  studentEmail: string;
  librarianId?: number | null;
  librarianName?: string | null;
  issueDate?: string | null;
  returnDate?: string | null;
  borrowStatus?: "borrowed" | "returned" | null;
  dueDate?: string | null;
  rejectionReason?: string | null;
}
