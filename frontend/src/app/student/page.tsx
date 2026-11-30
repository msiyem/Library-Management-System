import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle, BookOpen, ClipboardList, Search } from "lucide-react";

import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { ErrorState } from "@/components/shared/error-state";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { assetUrl } from "@/lib/const";
import { formatDate } from "@/lib/utils";
import { getStudentDashboard } from "./actions";
import { getCachedUser } from "@/lib/current-user";

export const metadata: Metadata = { title: "Student Dashboard" };

export default async function StudentDashboardPage() {
  const [result, user] = await Promise.all([getStudentDashboard(), getCachedUser()]);

  if (!result.success || !result.data) {
    return <ErrorState description={result.message} />;
  }

  const data = result.data;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome back${user?.name ? `, ${user.name.split(" ")[0]}` : ""}`}
        description="Here's what's happening with your library account."
        actions={
          <Button asChild>
            <Link href="/student/books">
              <Search className="size-4" />
              Search Books
            </Link>
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard title="Currently Borrowed" value={data.currentlyBorrowed} icon={<BookOpen className="size-5" />} />
        <StatCard title="Total Books Borrowed" value={data.totalBorrowed} icon={<ClipboardList className="size-5" />} />
        <StatCard title="Overdue Books" value={data.overdueCount} icon={<AlertTriangle className="size-5" />} tone={data.overdueCount ? "warning" : undefined} />
      </div>

      {data.overdueBooks.length > 0 && <Card><CardHeader><CardTitle className="text-destructive">Overdue books</CardTitle></CardHeader><CardContent className="space-y-3">{data.overdueBooks.map((book) => <div key={book.id} className="flex flex-wrap items-center justify-between gap-2"><div><p className="font-medium">{book.bookTitle}</p><p className="text-sm text-muted-foreground">Due {formatDate(book.dueDate)}</p></div><span className="text-sm font-medium text-destructive">{book.daysOverdue} {book.daysOverdue === 1 ? "day" : "days"} overdue</span></div>)}<Button variant="outline" size="sm" asChild><Link href="/student/borrows">View borrowing history</Link></Button></CardContent></Card>}

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Recently Borrowed</CardTitle>
          <Button variant="ghost" size="sm" asChild>
            <Link href="/student/borrows">View all</Link>
          </Button>
        </CardHeader>
        <CardContent>
          {data.recentlyBorrowed.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">You haven&apos;t borrowed any books yet.</p>
          ) : (
            <div className="divide-y divide-border">
              {data.recentlyBorrowed.map((borrow) => {
                const cover = assetUrl(borrow.bookCover);
                return (
                  <div key={borrow.id} className="flex items-center gap-4 py-3">
                    <div className="relative size-12 shrink-0 overflow-hidden rounded bg-muted">
                      {cover ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={cover} alt={borrow.bookTitle} className="h-full w-full object-cover" />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center">
                          <BookOpen className="size-5 text-muted-foreground/40" />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{borrow.bookTitle}</p>
                      <p className="text-xs text-muted-foreground">Borrowed {formatDate(borrow.issueDate)} · Due {formatDate(borrow.dueDate)}</p>
                    </div>
                    <StatusBadge status={borrow.status} />
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
