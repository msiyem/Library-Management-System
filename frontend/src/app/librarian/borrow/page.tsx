import type { Metadata } from "next";
import { PageHeader } from "@/components/shared/page-header";
import { UrlPagination } from "@/components/shared/url-pagination";
import { ErrorState } from "@/components/shared/error-state";
import { getActiveBorrows } from "./actions";
import { BorrowDeskTable } from "./borrow-desk-table";
import { IssueBookDialog } from "./issue-book-dialog";

export const metadata: Metadata = { title: "Issue / Return" };

export default async function LibrarianBorrowPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const { page } = await searchParams;
  const result = await getActiveBorrows({ page: page ? Number(page) : 1, limit: 15 });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Issue / Return"
        description="Issue books to students and process returns for currently checked-out copies."
        actions={<IssueBookDialog />}
      />

      {!result.success || !result.data ? (
        <ErrorState description={result.message} />
      ) : (
        <>
          <BorrowDeskTable borrows={result.data.items} />
          <UrlPagination meta={result.data.meta} />
        </>
      )}
    </div>
  );
}
