import type { Metadata } from "next";
import { PageHeader } from "@/components/shared/page-header";
import { BookFilterBar } from "@/components/books/book-filter-bar";
import { BookGrid } from "@/components/books/book-grid";
import { StudentBorrowButton } from "@/components/books/student-borrow-button";
import { UrlPagination } from "@/components/shared/url-pagination";
import { ErrorState } from "@/components/shared/error-state";
import { getBooks } from "@/actions/book-actions";
import { getCategories } from "@/actions/category-actions";
import type { BookFilters } from "@/types/book";

export const metadata: Metadata = { title: "Search Books" };

export default async function StudentBooksPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const sp = await searchParams;
  const filters: BookFilters = {
    q: sp.q,
    category: sp.category,
    availability: sp.availability as BookFilters["availability"],
    page: sp.page ? Number(sp.page) : 1,
    limit: 15,
  };

  const [booksResult, categoriesResult] = await Promise.all([getBooks(filters), getCategories()]);

  return (
    <div className="space-y-6">
      <PageHeader title="Search Books" description="Browse the catalog and check current availability." />

      <BookFilterBar categories={categoriesResult.data ?? []} />

      {!booksResult.success || !booksResult.data ? (
        <ErrorState description={booksResult.message} />
      ) : (
        <>
          <BookGrid
            books={booksResult.data.items}
            hrefFor={(book) => `/student/books/${book.id}`}
            footerFor={(book) => (
              <StudentBorrowButton bookId={book.id} title={book.title} availableCopies={book.availableCopies} />
            )}
          />
          <UrlPagination meta={booksResult.data.meta} />
        </>
      )}
    </div>
  );
}
