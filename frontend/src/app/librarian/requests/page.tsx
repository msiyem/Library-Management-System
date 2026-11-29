import type { Metadata } from "next";
import { PageHeader } from "@/components/shared/page-header";
import { ErrorState } from "@/components/shared/error-state";
import { UrlPagination } from "@/components/shared/url-pagination";
import { BorrowRequestsQueue } from "./borrow-requests-queue";
import { getBorrowRequests } from "./actions";
import { EntitySearchBar } from "@/components/shared/entity-search-bar";

export const metadata: Metadata = { title: "Borrow Requests" };
export default async function BorrowRequestsPage({ searchParams }: { searchParams: Promise<{ page?: string; search?: string }> }) {
  const { page, search } = await searchParams;
  const result = await getBorrowRequests({ page: page ? Number(page) : 1, search });
  return <div className="space-y-6"><PageHeader title="Borrow Requests" description="Review pending student requests and issue books automatically on approval." />{!result.success || !result.data ? <ErrorState description={result.message} /> : <><EntitySearchBar placeholder="Search by book or student name..." /><BorrowRequestsQueue requests={result.data.items} /><UrlPagination meta={result.data.meta} /></>}</div>;
}
