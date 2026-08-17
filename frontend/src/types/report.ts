export type ReportType = "issued-books" | "returned-books" | "student-history" | "daily-issued" | "monthly-issued";

export interface ReportResult {
  report: string;
  count: number;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  rows: Record<string, any>[];
  [key: string]: unknown;
}
