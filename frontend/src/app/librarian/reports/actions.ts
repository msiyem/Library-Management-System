"use server";

import { private_api_call } from "@/actions/private_api_call";
import { ActionResult } from "@/types/api";
import { ReportResult, ReportType } from "@/types/report";

interface ReportParams {
  from?: string;
  to?: string;
  studentId?: string;
  date?: string;
  year?: string;
  month?: string;
}

function buildPath(type: ReportType, params: ReportParams): string {
  switch (type) {
    case "issued-books":
      return "reports/issued-books";
    case "returned-books": {
      const q = new URLSearchParams();
      if (params.from) q.set("from", params.from);
      if (params.to) q.set("to", params.to);
      return `reports/returned-books?${q.toString()}`;
    }
    case "student-history":
      return `reports/student/${params.studentId}`;
    case "daily-issued": {
      const q = new URLSearchParams();
      if (params.date) q.set("date", params.date);
      return `reports/daily-issued?${q.toString()}`;
    }
    case "monthly-issued": {
      const q = new URLSearchParams();
      if (params.year) q.set("year", params.year);
      if (params.month) q.set("month", params.month);
      return `reports/monthly-issued?${q.toString()}`;
    }
  }
}

export async function getReport(type: ReportType, params: ReportParams): Promise<ActionResult<ReportResult>> {
  try {
    if (type === "returned-books" && (!params.from || !params.to)) {
      return { success: false, data: null, message: "Please select both a 'from' and 'to' date." };
    }
    if (type === "student-history" && !params.studentId) {
      return { success: false, data: null, message: "Please select a student first." };
    }

    return await private_api_call<ReportResult>({ path: buildPath(type, params), method: "GET" });
  } catch (error) {
    console.error("getReport failed:", error);
    return { success: false, data: null, message: "Failed to generate report" };
  }
}
