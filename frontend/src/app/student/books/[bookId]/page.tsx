import { notFound } from "next/navigation";
import { getBookById } from "@/actions/book-actions";
import { getBookCopiesAction } from "@/app/librarian/books/actions";
import { BookDetailsPanel } from "@/components/books/book-details-panel";

export default async function StudentBookDetailsPage({ params }: { params: Promise<{ bookId: string }> }) {
  const { bookId } = await params;
  const id = Number(bookId);
  if (!Number.isInteger(id) || id < 1) notFound();
  const [book, copies] = await Promise.all([getBookById(id), getBookCopiesAction(id)]);
  if (!book.success || !book.data) notFound();
  return <div className="space-y-6"><BookDetailsPanel book={book.data} copies={copies.success ? copies.data || [] : []} role="student" /></div>;
}
