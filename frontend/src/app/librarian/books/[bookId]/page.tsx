import { notFound } from "next/navigation";
import { getBookById } from "@/actions/book-actions";
import { getBookCopiesAction } from "../actions";
import { BookDetailsPanel } from "@/components/books/book-details-panel";
import { getCategories } from "@/actions/category-actions";
import { getPublishers } from "@/actions/publisher-actions";
import { getAuthors } from "@/actions/author-actions";

export default async function LibrarianBookDetailsPage({ params }: { params: Promise<{ bookId: string }> }) {
  const { bookId } = await params;
  const id = Number(bookId);
  if (!Number.isInteger(id) || id < 1) notFound();
  const [book, copies, categories, publishers, authors] = await Promise.all([getBookById(id), getBookCopiesAction(id), getCategories(), getPublishers(), getAuthors()]);
  if (!book.success || !book.data) notFound();
  return <div className="space-y-6"><BookDetailsPanel book={book.data} copies={copies.success ? copies.data || [] : []} role="librarian" categories={categories.data ?? []} publishers={publishers.data ?? []} authors={authors.data ?? []} /></div>;
}
