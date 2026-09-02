import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/shared/page-header";
import { UrlPagination } from "@/components/shared/url-pagination";
import { ErrorState } from "@/components/shared/error-state";
import { EntitySearchBar } from "@/components/shared/entity-search-bar";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { initials } from "@/lib/utils";
import { getStudents } from "./actions";
import { StudentCsvUploadButton } from "./student-csv-upload-button";

export const metadata: Metadata = { title: "Students" };

export default async function LibrarianStudentsPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string; page?: string }>;
}) {
  const { search, page } = await searchParams;
  const result = await getStudents({ search, page: page ? Number(page) : 1, limit: 15 });

  const departments = ["SWE", "CSE", "EEE"];

  const regPrefixes = {
    SWE: "20228310",
    CSE: "20223310",
    EEE: "20223380",
  };


  return (
    <div className="space-y-6">
      <PageHeader title="Students" description="Browse students and view their borrowing history." />

      <EntitySearchBar placeholder="Search by name or email..." />

      <div className="flex justify-end">
        <StudentCsvUploadButton />
      </div>

      {!result.success || !result.data ? (
        <ErrorState description={result.message} />
      ) : result.data.items.length === 0 ? (
        <div className="rounded-xl border border-dashed p-12 text-center text-sm text-muted-foreground">
          No students found.
        </div>
      ) : (
        <>
          <div className="overflow-hidden rounded-xl border border-border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Student</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Registration Number</TableHead>
                  <TableHead>Department</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {result.data.items.map((student, index) => {
                  const department = departments[index % departments.length];

                  const regNo = `${regPrefixes[department]}${String(
                    student.id
                  ).padStart(2, "0")}`;

                  return (
                    <TableRow key={student.id}>
                      <TableCell>
                        <Link
                          href={`/librarian/students/${student.id}`}
                          className="flex items-center gap-3 hover:underline"
                        >
                          <Avatar className="size-8">
                            <AvatarFallback className="text-xs">
                              {initials(student.name)}
                            </AvatarFallback>
                          </Avatar>

                          <div>
                            <p className="font-medium">{student.name}</p>
                            <p className="text-xs text-muted-foreground">
                              {student.email}
                            </p>
                          </div>
                        </Link>
                      </TableCell>

                      <TableCell className="text-muted-foreground">
                        {student.email}
                      </TableCell>

                      <TableCell className="text-muted-foreground">
                        {regNo}
                      </TableCell>

                      <TableCell className="text-muted-foreground">
                        {department}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
          <UrlPagination meta={result.data.meta} />
        </>
      )}
    </div>
  );
}
