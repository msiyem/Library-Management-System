import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Card, CardContent } from "@/components/ui/card";
import { PageHeader } from "@/components/shared/page-header";
import { UrlPagination } from "@/components/shared/url-pagination";
import { ErrorState } from "@/components/shared/error-state";
import { BorrowRecordsTable } from "@/components/borrow/borrow-records-table";
import { initials } from "@/lib/utils";
import { getStudentBorrowHistory } from "../actions";

export const metadata: Metadata = { title: "Student History" };

interface PageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ page?: string }>;
}

export default async function StudentHistoryPage({ params, searchParams }: PageProps) {
  const { id } = await params;
  const { page } = await searchParams;

  const result = await getStudentBorrowHistory(Number(id), { page: page ? Number(page) : 1, limit: 10 });

  if (!result.success && result.message?.toLowerCase().includes("not found")) {
    notFound();
  }

  if (!result.success || !result.data) {
    return <ErrorState description={result.message} />;
  }

  const { student, borrows, meta } = result.data;

  return (
    <div className="space-y-6">
      <PageHeader title="Student Borrowing History" />

      <Card>
        <CardContent className="flex items-center gap-4 py-6">
          <Avatar className="size-14">
            <AvatarFallback>{initials(student.name)}</AvatarFallback>
          </Avatar>
          <div>
            <h2 className="text-lg font-semibold">{student.name}</h2>
            <p className="text-sm text-muted-foreground">{student.email}</p>
            {student.phone && <p className="text-sm text-muted-foreground">{student.phone}</p>}
          </div>
        </CardContent>
      </Card>

      <div>
        <h3 className="mb-3 font-medium">Borrow History</h3>
        <BorrowRecordsTable borrows={borrows} showStudent={false} />
        <div className="mt-4">
          <UrlPagination meta={meta} />
        </div>
      </div>
    </div>
  );
}
