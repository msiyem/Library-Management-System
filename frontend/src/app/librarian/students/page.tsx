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
import { StudentExcelUploadButton } from "./student-excel-upload-button";
import { AddStudentButton } from "./add-student-dialog";
import { StudentStatusButton } from "./student-status-button";
import { StudentDirectoryFilters } from "./student-directory-filters";

export const metadata: Metadata = { title: "Students" };

export default async function LibrarianStudentsPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string; department?: string; session?: string; page?: string }>;
}) {
  const { search, department, session, page } = await searchParams;
  const result = await getStudents({ search, department, session, page: page ? Number(page) : 1, limit: 15 });

  return (
    <div className="space-y-6">
      <PageHeader title="Students" description="Browse students and view their borrowing history." />

      <div className="flex flex-wrap gap-3">
        <EntitySearchBar placeholder="Search by name, email, or registration no..." className="w-full sm:w-96 flex-none" />
        {result.success && result.data && <StudentDirectoryFilters departments={result.data.departments} sessions={result.data.sessions} />}
      </div>

      <div className="flex flex-wrap justify-end gap-2">
        <AddStudentButton />
        <StudentExcelUploadButton />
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
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Account</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {result.data.items.map((student) => {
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
                        {student.registrationNo || "—"}
                      </TableCell>

                      <TableCell className="text-muted-foreground">
                        {student.department || "—"}
                      </TableCell>
                      <TableCell>{student.isActive ? "Active" : "Inactive"}</TableCell>
                      <TableCell className="text-right"><StudentStatusButton id={student.id} isActive={student.isActive} /></TableCell>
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
