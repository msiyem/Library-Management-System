import type { Metadata } from "next";
import { PageHeader } from "@/components/shared/page-header";
import { BookFilterBar } from "@/components/books/book-filter-bar";
import { UrlPagination } from "@/components/shared/url-pagination";
import { ErrorState } from "@/components/shared/error-state";
import { getBooks } from "@/actions/book-actions";
import { getCategories } from "@/actions/category-actions";
import { getPublishers } from "@/actions/publisher-actions";
import { getAuthors } from "@/actions/author-actions";
import { BookManagementTable } from "./book-management-table";
import type { BookFilters } from "@/types/book";

export const metadata: Metadata = { title: "Manage Books" };

export default async function LibrarianBooksPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const sp = await searchParams;
  const filters: BookFilters = {
    q: sp.q,
    category: sp.category,
    availability: sp.availability as BookFilters["availability"],
    missingField: sp.missing_field,
    page: sp.page ? Number(sp.page) : 1,
    limit: 12,
    includeArchived: true,
  };

  const [booksResult, categoriesResult, publishersResult, authorsResult] = await Promise.all([
    getBooks(filters),
    getCategories(),
    getPublishers(),
    getAuthors(),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader title="Manage Books" description="Add, edit, archive, and remove books from the catalog. Archived books stay out of borrowing searches." />

      <BookFilterBar categories={categoriesResult.data ?? []} showMissingFieldFilter />

      {!booksResult.success || !booksResult.data ? (
        <ErrorState description={booksResult.message} />
      ) : (
        <>
          <BookManagementTable
            books={booksResult.data.items}
            categories={categoriesResult.data ?? []}
            publishers={publishersResult.data ?? []}
            authors={authorsResult.data ?? []}
          />
          <UrlPagination meta={booksResult.data.meta} />
        </>
      )}
    </div>
  );
}
