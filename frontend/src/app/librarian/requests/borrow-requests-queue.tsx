"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatDate } from "@/lib/utils";
import type { BorrowRequestResponse } from "@/types/borrow-request";
import { processBorrowRequest } from "./actions";

export function BorrowRequestsQueue({ requests }: { requests: BorrowRequestResponse[] }) {
  const router = useRouter();
  const [processingId, setProcessingId] = useState<number | null>(null);
  const handleProcess = async (request: BorrowRequestResponse, action: "accept" | "reject") => {
    setProcessingId(request.id);
    const result = await processBorrowRequest(request.id, action);
    if (result.success) {
      toast.success(action === "accept" ? `"${request.bookTitle}" has been issued to ${request.studentName}.` : "Borrow request rejected.");
      router.refresh();
    } else toast.error(result.message || "Could not process borrow request.");
    setProcessingId(null);
  };
  if (!requests.length) return <div className="rounded-xl border border-dashed p-12 text-center text-sm text-muted-foreground">No pending borrow requests.</div>;
  return <div className="overflow-hidden rounded-xl border border-border bg-card"><Table><TableHeader><TableRow><TableHead>Book</TableHead><TableHead>Student</TableHead><TableHead>Requested</TableHead><TableHead className="text-right">Action</TableHead></TableRow></TableHeader><TableBody>{requests.map((request) => <TableRow key={request.id}><TableCell className="font-medium">{request.bookTitle}</TableCell><TableCell><p>{request.studentName}</p><p className="text-xs text-muted-foreground">{request.studentEmail}</p></TableCell><TableCell className="text-muted-foreground">{formatDate(request.requestedAt)}</TableCell><TableCell className="space-x-2 text-right"><Button size="sm" onClick={() => handleProcess(request, "accept")} disabled={processingId === request.id}>{processingId === request.id ? <Loader2 className="animate-spin" /> : <Check />} Accept</Button><Button size="sm" variant="outline" onClick={() => handleProcess(request, "reject")} disabled={processingId === request.id}><X /> Reject</Button></TableCell></TableRow>)}</TableBody></Table></div>;
}
