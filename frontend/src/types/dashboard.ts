import { BorrowResponse } from "./borrow";

export interface LibrarianDashboard {
  totalBooks: number;
  totalCopies: number;
  availableBooks: number;
  borrowedBooks: number;
  issuedToday: number;
  returnedToday: number;
}

export interface StudentDashboard {
  currentlyBorrowed: number;
  totalBorrowed: number;
  recentlyBorrowed: Pick<BorrowResponse, "id" | "issueDate" | "returnDate" | "status" | "bookId" | "bookTitle" | "bookCover">[];
}
