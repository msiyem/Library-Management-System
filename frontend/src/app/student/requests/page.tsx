import type { Metadata } from "next";
import { PageHeader } from "@/components/shared/page-header";
import { ErrorState } from "@/components/shared/error-state";
import { UrlPagination } from "@/components/shared/url-pagination";
import { BorrowRequestsTable } from "@/components/borrow/borrow-requests-table";
import { getMyBorrowRequests } from "./actions";

export const metadata: Metadata = { title: "My Borrow Requests" };

export default async function MyBorrowRequestsPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const { page } = await searchParams;
  const result = await getMyBorrowRequests({ page: page ? Number(page) : 1 });
  return (
    <div className="space-y-6">
      <PageHeader title="My Borrow Requests" description="Track librarian approval and automatic borrowing for your requests." />
      {!result.success || !result.data ? <ErrorState description={result.message} /> : <><BorrowRequestsTable requests={result.data.items} /><UrlPagination meta={result.data.meta} /></>}
    </div>
  );
}
