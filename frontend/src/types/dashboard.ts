import { BorrowResponse } from "./borrow";

export interface LibrarianDashboard {
  totalBooks: number;
  totalCopies: number;
  availableBooks: number;
  borrowedBooks: number;
  issuedToday: number;
  returnedToday: number;
  pendingRequests: number;
  overdueBooks: number;
  borrowingPeriodDays: number;
}

export interface StudentDashboard {
  currentlyBorrowed: number;
  totalBorrowed: number;
  recentlyBorrowed: Pick<BorrowResponse, "id" | "issueDate" | "dueDate" | "returnDate" | "status" | "bookId" | "bookTitle" | "bookCover">[];
  overdueCount: number;
  overdueBooks: { id: number; dueDate: string; daysOverdue: number; bookId: number; bookTitle: string }[];
}
