"use client";

import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { PaginationControls } from "./pagination-controls";
import type { PaginationMeta } from "@/types/api";

export function UrlPagination({ meta }: { meta: PaginationMeta }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const handlePageChange = (page: number) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("page", String(page));
    router.push(`${pathname}?${params.toString()}`);
  };

  return <PaginationControls page={meta.page} totalPages={meta.totalPages} onPageChange={handlePageChange} />;
}
