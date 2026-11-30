"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Loader2, Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { DefaultSelect } from "@/components/app_inputs/DefaultSelect";
import TextInput from "@/components/app_inputs/text_input";
import { AsyncCombobox, type ComboboxOption } from "@/components/shared/async-combobox";
import { searchStudentsAction } from "@/actions/student-actions";
import { getReport } from "./actions";
import { todayIsoDate } from "@/lib/utils";
import type { ReportType } from "@/types/report";

const REPORT_OPTIONS: { label: string; value: ReportType }[] = [
  { label: "Books Currently Issued", value: "issued-books" },
  { label: "Books Returned (Date Range)", value: "returned-books" },
  { label: "Student Borrowing History", value: "student-history" },
  { label: "Daily Issued Books", value: "daily-issued" },
  { label: "Monthly Issued Books", value: "monthly-issued" },
];

export function ReportView() {
  const [type, setType] = useState<ReportType>("issued-books");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [student, setStudent] = useState<ComboboxOption | null>(null);
  const [date, setDate] = useState(todayIsoDate());
  const today = todayIsoDate();
  const [year, setYear] = useState(today.slice(0, 4));
  const [month, setMonth] = useState(String(Number(today.slice(5, 7))));

  const [loading, setLoading] = useState(false);
  const [hasGenerated, setHasGenerated] = useState(false);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [rows, setRows] = useState<Record<string, any>[]>([]);

  const searchStudents = async (query: string): Promise<ComboboxOption[]> => {
    const students = await searchStudentsAction(query);
    return students.map((s) => ({ value: String(s.id), label: s.name, description: s.email }));
  };

  const handleGenerate = async () => {
    setLoading(true);
    try {
      const result = await getReport(type, {
        from: from || undefined,
        to: to || undefined,
        studentId: student?.value,
        date: date || undefined,
        year: year || undefined,
        month: month || undefined,
      });

      if (result.success && result.data) {
        setRows(result.data.rows);
        setHasGenerated(true);
      } else {
        toast.error(result.message || "Failed to generate report");
      }
    } catch (error) {
      console.error("Unexpected error generating report:", error);
      toast.error(error instanceof Error ? error.message : "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const columns = rows.length > 0 ? Object.keys(rows[0]) : [];

  return (
    <div className="space-y-6">
      <Card>
        <CardContent className="flex flex-col gap-4 py-6 sm:flex-row sm:flex-wrap sm:items-end">
          <div className="w-full sm:w-64">
            <label className="mb-1 block text-sm font-medium">Report Type</label>
            <DefaultSelect value={type} onValueChange={(v) => setType(v as ReportType)} className="w-full" options={REPORT_OPTIONS} />
          </div>

          {type === "returned-books" && (
            <>
              <div className="w-full sm:w-44">
                <TextInput id="from" type="date" label="From" value={from} onChange={setFrom} />
              </div>
              <div className="w-full sm:w-44">
                <TextInput id="to" type="date" label="To" value={to} onChange={setTo} />
              </div>
            </>
          )}

          {type === "student-history" && (
            <div className="w-full sm:w-64">
              <label className="mb-1 block text-sm font-medium">Student</label>
              <AsyncCombobox placeholder="Search student..." selected={student} onSelect={setStudent} onSearch={searchStudents} />
            </div>
          )}

          {type === "daily-issued" && (
            <div className="w-full sm:w-44">
              <TextInput id="date" type="date" label="Date" value={date} onChange={setDate} />
            </div>
          )}

          {type === "monthly-issued" && (
            <>
              <div className="w-full sm:w-32">
                <TextInput id="year" type="number" label="Year" value={year} onChange={setYear} />
              </div>
              <div className="w-full sm:w-32">
                <TextInput id="month" type="number" label="Month" value={month} onChange={setMonth} />
              </div>
            </>
          )}

          <Button className="gap-2" onClick={handleGenerate} disabled={loading}>
            {loading ? <Loader2 className="size-4 animate-spin" /> : <Search className="size-4" />}
            Generate
          </Button>
        </CardContent>
      </Card>

      {hasGenerated && (
        <div className="overflow-x-auto rounded-xl border border-border bg-card">
          {rows.length === 0 ? (
            <div className="p-12 text-center text-sm text-muted-foreground">No data available for the selected filters.</div>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/50">
                  {columns.map((col) => (
                    <th key={col} className="whitespace-nowrap px-4 py-2 text-left font-medium text-muted-foreground">
                      {col.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase())}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row, idx) => (
                  <tr key={idx} className="border-b last:border-0 hover:bg-muted/30">
                    {columns.map((col) => (
                      <td key={col} className="whitespace-nowrap px-4 py-2">
                        {col === "isOverdue" ? (row[col] ? "Overdue" : "On time") : col === "accessionNumber" && !row[col] ? "Not recorded" : row[col] === null || row[col] === undefined ? "-" : String(row[col])}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
}
