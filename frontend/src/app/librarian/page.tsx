import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle, BookCheck, BookOpen, CalendarCheck, CalendarClock, ClipboardList, Library, Undo2 } from "lucide-react";

import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { ErrorState } from "@/components/shared/error-state";
import { Button } from "@/components/ui/button";
import { getLibrarianDashboard } from "./actions";
import { getCachedUser } from "@/lib/current-user";
import { BorrowingPeriodControl } from "./borrowing-period-control";

export const metadata: Metadata = { title: "Librarian Dashboard" };

export default async function LibrarianDashboardPage() {
  const [result, user] = await Promise.all([getLibrarianDashboard(), getCachedUser()]);

  if (!result.success || !result.data) {
    return <ErrorState description={result.message} />;
  }

  const data = result.data;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome back${user?.name ? `, ${user.name.split(" ")[0]}` : ""}`}
        description="Today's library activity at a glance."
        actions={
          <Button asChild>
            <Link href="/librarian/requests">Review Borrow Requests</Link>
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard title="Total Books" value={data.totalBooks} icon={<Library className="size-5" />} />
        <StatCard title="Total Copies" value={data.totalCopies} icon={<BookOpen className="size-5" />} />
        <StatCard title="Available Copies" value={data.availableBooks} icon={<BookCheck className="size-5" />} tone="success" />
        <StatCard title="Currently Borrowed" value={data.borrowedBooks} icon={<CalendarClock className="size-5" />} tone="warning" />
        <StatCard title="Issued Today" value={data.issuedToday} icon={<CalendarCheck className="size-5" />} />
        <StatCard title="Returned Today" value={data.returnedToday} icon={<Undo2 className="size-5" />} />
        <StatCard title="Pending Requests" value={data.pendingRequests} icon={<ClipboardList className="size-5" />} tone={data.pendingRequests ? "warning" : undefined} />
        <StatCard title="Overdue Books" value={data.overdueBooks} icon={<AlertTriangle className="size-5" />} tone={data.overdueBooks ? "destructive" : undefined} />
      </div>

      <BorrowingPeriodControl days={data.borrowingPeriodDays} />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Button variant="outline" className="h-auto flex-col gap-2 py-4" asChild>
          <Link href="/librarian/borrow">
            <CalendarClock className="size-5" />
            Issue / Return Book
          </Link>
        </Button>
        <Button variant="outline" className="h-auto flex-col gap-2 py-4" asChild>
          <Link href="/librarian/requests">
            <ClipboardList className="size-5" />
            Pending Requests ({data.pendingRequests})
          </Link>
        </Button>
        <Button variant="outline" className="h-auto flex-col gap-2 py-4" asChild>
          <Link href="/librarian/records"><AlertTriangle className="size-5" />Borrowing Records ({data.overdueBooks} overdue)</Link>
        </Button>
        <Button variant="outline" className="h-auto flex-col gap-2 py-4" asChild>
          <Link href="/librarian/books">
            <Library className="size-5" />
            Manage Books
          </Link>
        </Button>
        <Button variant="outline" className="h-auto flex-col gap-2 py-4" asChild>
          <Link href="/librarian/students">
            <BookOpen className="size-5" />
            View Students
          </Link>
        </Button>
        <Button variant="outline" className="h-auto flex-col gap-2 py-4" asChild>
          <Link href="/librarian/reports">
            <CalendarCheck className="size-5" />
            Generate Reports
          </Link>
        </Button>
      </div>
    </div>
  );
}
