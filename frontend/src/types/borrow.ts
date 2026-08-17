export type BorrowStatus = "borrowed" | "returned";

export interface BorrowResponse {
  id: number;
  issueDate: string;
  returnDate?: string | null;
  status: BorrowStatus;
  createdAt: string;
  bookId: number;
  bookTitle: string;
  bookIsbn: string;
  bookCover?: string | null;
  studentId: number;
  studentName: string;
  studentEmail: string;
  librarianId?: number | null;
  librarianName?: string | null;
}
