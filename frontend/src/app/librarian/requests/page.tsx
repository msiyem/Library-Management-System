import type { Metadata } from "next";
import { PageHeader } from "@/components/shared/page-header";
import { ErrorState } from "@/components/shared/error-state";
import { UrlPagination } from "@/components/shared/url-pagination";
import { BorrowRequestsQueue } from "./borrow-requests-queue";
import { getBorrowRequests } from "./actions";
import { EntitySearchBar } from "@/components/shared/entity-search-bar";
import { StatusFilterSelect } from "@/components/shared/status-filter-select";

export const metadata: Metadata = { title: "Borrow Requests" };
export default async function BorrowRequestsPage({ searchParams }: { searchParams: Promise<{ page?: string; search?: string; status?: "pending" | "accepted" | "rejected" | "cancelled" }> }) {
  const { page, search, status } = await searchParams;
  const result = await getBorrowRequests({ page: page ? Number(page) : 1, search, status });
  return <div className="space-y-6"><PageHeader title="Borrow Requests" description="Review requests and see processing outcomes, including rejection reasons." />{!result.success || !result.data ? <ErrorState description={result.message} /> : <><EntitySearchBar placeholder="Search by student reg no. or accession no..." /><StatusFilterSelect options={[{ label: "Pending requests", value: "all" }, { label: "Pending", value: "pending" }, { label: "Accepted", value: "accepted" }, { label: "Rejected", value: "rejected" }, { label: "Cancelled", value: "cancelled" }]} /><BorrowRequestsQueue requests={result.data.items} /><UrlPagination meta={result.data.meta} /></>}</div>;
}
