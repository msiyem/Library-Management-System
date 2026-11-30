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
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";

export function BorrowRequestsQueue({ requests }: { requests: BorrowRequestResponse[] }) {
  const router = useRouter();
  const [processingId, setProcessingId] = useState<number | null>(null);
  const [rejecting, setRejecting] = useState<BorrowRequestResponse | null>(null);
  const [reason, setReason] = useState("");
  const handleProcess = async (request: BorrowRequestResponse, action: "accept" | "reject", rejectionReason?: string) => {
    setProcessingId(request.id);
    const result = await processBorrowRequest(request.id, action, rejectionReason);
    if (result.success) {
      toast.success(action === "accept" ? `"${request.bookTitle}" has been issued to ${request.studentName}.` : "Borrow request rejected.");
      setRejecting(null);
      setReason("");
      router.refresh();
    } else toast.error(result.message || "Could not process borrow request.");
    setProcessingId(null);
  };
  if (!requests.length) return <div className="rounded-xl border border-dashed p-12 text-center text-sm text-muted-foreground">No borrow requests found.</div>;
  return <>
    <div className="overflow-hidden rounded-xl border border-border bg-card"><Table><TableHeader><TableRow><TableHead>Book</TableHead><TableHead>Student</TableHead><TableHead>Requested</TableHead><TableHead>Status / Outcome</TableHead><TableHead className="text-right">Action</TableHead></TableRow></TableHeader><TableBody>{requests.map((request) => <TableRow key={request.id}><TableCell className="font-medium">{request.bookTitle}</TableCell><TableCell><p>{request.studentName}</p><p className="text-xs text-muted-foreground">{request.studentEmail}</p></TableCell><TableCell className="text-muted-foreground">{formatDate(request.requestedAt)}</TableCell><TableCell><p className="capitalize">{request.status}</p>{request.rejectionReason && <p className="max-w-xs text-xs text-muted-foreground">Reason: {request.rejectionReason}</p>}</TableCell><TableCell className="space-x-2 text-right">{request.status === "pending" ? <><Button size="sm" onClick={() => handleProcess(request, "accept")} disabled={processingId === request.id}>{processingId === request.id ? <Loader2 className="animate-spin" /> : <Check />} Accept</Button><Button size="sm" variant="outline" onClick={() => { setRejecting(request); setReason(""); }} disabled={processingId === request.id}><X /> Reject</Button></> : request.issueDate ? <span className="text-xs text-muted-foreground">Issued {formatDate(request.issueDate)}</span> : null}</TableCell></TableRow>)}</TableBody></Table></div>
    <Dialog open={!!rejecting} onOpenChange={(open) => !open && setRejecting(null)}><DialogContent><DialogHeader><DialogTitle>Reject borrow request</DialogTitle></DialogHeader><p className="text-sm text-muted-foreground">Provide a reason for rejecting {rejecting?.studentName}&apos;s request for “{rejecting?.bookTitle}”.</p><Textarea value={reason} onChange={(event) => setReason(event.target.value)} maxLength={1000} placeholder="Reason for rejection" /><DialogFooter><Button variant="outline" onClick={() => setRejecting(null)}>Cancel</Button><Button variant="destructive" disabled={!reason.trim() || processingId !== null} onClick={() => rejecting && handleProcess(rejecting, "reject", reason.trim())}>{processingId === rejecting?.id ? <Loader2 className="animate-spin" /> : <X />} Reject Request</Button></DialogFooter></DialogContent></Dialog>
  </>;
}
