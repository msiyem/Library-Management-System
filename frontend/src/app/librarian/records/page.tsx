import type { Metadata } from "next";
import { PageHeader } from "@/components/shared/page-header";
import { UrlPagination } from "@/components/shared/url-pagination";
import { ErrorState } from "@/components/shared/error-state";
import { StatusFilterSelect } from "@/components/shared/status-filter-select";
import { BorrowRecordsTable } from "@/components/borrow/borrow-records-table";
import { getAllBorrowRecords } from "./actions";

export const metadata: Metadata = { title: "Borrow Records" };

const STATUS_OPTIONS = [
  { label: "All Statuses", value: "all" },
  { label: "Borrowed", value: "borrowed" },
  { label: "Returned", value: "returned" },
];

export default async function LibrarianRecordsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; page?: string }>;
}) {
  const { status, page } = await searchParams;
  const result = await getAllBorrowRecords({ status, page: page ? Number(page) : 1, limit: 15 });

  return (
    <div className="space-y-6">
      <PageHeader title="Borrow Records" description="Every book issue and return transaction." />

      <StatusFilterSelect options={STATUS_OPTIONS} />

      {!result.success || !result.data ? (
        <ErrorState description={result.message} />
      ) : (
        <>
          <BorrowRecordsTable borrows={result.data.items} />
          <UrlPagination meta={result.data.meta} />
        </>
      )}
    </div>
  );
}
