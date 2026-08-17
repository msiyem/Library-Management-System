import type { Metadata } from "next";
import { PageHeader } from "@/components/shared/page-header";
import { UrlPagination } from "@/components/shared/url-pagination";
import { ErrorState } from "@/components/shared/error-state";
import { StatusFilterSelect } from "@/components/shared/status-filter-select";
import { BorrowRecordsTable } from "@/components/borrow/borrow-records-table";
import { getMyBorrows } from "./actions";

export const metadata: Metadata = { title: "My Borrows" };

const STATUS_OPTIONS = [
  { label: "All", value: "all" },
  { label: "Currently Borrowed", value: "borrowed" },
  { label: "Returned", value: "returned" },
];

export default async function StudentBorrowsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; page?: string }>;
}) {
  const { status, page } = await searchParams;
  const result = await getMyBorrows({ status, page: page ? Number(page) : 1, limit: 10 });

  return (
    <div className="space-y-6">
      <PageHeader title="My Borrows" description="Your currently borrowed and previously borrowed books." />

      <StatusFilterSelect options={STATUS_OPTIONS} />

      {!result.success || !result.data ? (
        <ErrorState description={result.message} />
      ) : (
        <>
          <BorrowRecordsTable borrows={result.data.items} showStudent={false} />
          <UrlPagination meta={result.data.meta} />
        </>
      )}
    </div>
  );
}
