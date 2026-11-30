import { notFound } from "next/navigation";
import { PageHeader } from "@/components/shared/page-header";
import { getBookById } from "@/actions/book-actions";
import { getBookCopiesAction } from "@/app/librarian/books/actions";
import { BookDetailsPanel } from "@/components/books/book-details-panel";

export default async function StudentBookDetailsPage({ params }: { params: Promise<{ bookId: string }> }) {
  const { bookId } = await params;
  const id = Number(bookId);
  if (!Number.isInteger(id) || id < 1) notFound();
  const [book, copies] = await Promise.all([getBookById(id), getBookCopiesAction(id)]);
  if (!book.success || !book.data) notFound();
  return <div className="space-y-6"><PageHeader title="Book Details" description="Book information and available physical copies." /><BookDetailsPanel book={book.data} copies={copies.success ? copies.data || [] : []} role="student" /></div>;
}
