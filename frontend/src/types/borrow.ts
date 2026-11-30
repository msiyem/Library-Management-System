export type BorrowStatus = "borrowed" | "returned";

export interface BorrowResponse {
  id: number;
  issueDate: string;
  dueDate: string;
  returnDate?: string | null;
  status: BorrowStatus;
  bookCopyId?: number | null;
  accessionNumber?: string | null;
  createdAt: string;
  bookId: number;
  bookTitle: string;
  bookIsbn: string;
  bookAccNo?: string | null;
  bookCover?: string | null;
  studentId: number;
  studentName: string;
  studentEmail: string;
  librarianId?: number | null;
  librarianName?: string | null;
}
