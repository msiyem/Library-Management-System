"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { createBorrowRequestAction } from "@/app/student/actions";
import { updateBookCopyAction, assignAllAccessionsAction, type BookCopyResponse } from "@/app/librarian/books/actions";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { BookResponse } from "@/types/book";

const fields: [string, keyof BookResponse][] = [
  ["Author", "authorName"], ["Publisher", "publisherName"], ["Category", "categoryName"], ["Edition", "edition"],
  ["Publication year", "publicationYear"], ["ISBN", "isbn"], ["Language", "language"], ["Publication place", "publicationPlace"],
  ["Volume", "volume"], ["Binding", "binding"], ["Pages", "pages"], ["Price", "price"], ["Bill details", "billDetails"],
  ["Source", "source"], ["Call number", "callNumber"], ["Book shelf", "shelfNumber"], ["Remarks", "remark"], ["Description", "description"],
];
const ACCESSION_PATTERN = /^[A-Za-z0-9._/-]{1,30}$/;
function parseAccession(value: string) {
  const match = value.trim().match(/^(.*?)(\d+)$/);
  return match ? { prefix: match[1], digits: match[2], number: Number(match[2]) } : null;
}

export function BookDetailsPanel({ book, copies, role }: { book: BookResponse; copies: BookCopyResponse[]; role: "student" | "librarian" }) {
  const router = useRouter();
  const [selectedId, setSelectedId] = useState("");
  const [accession, setAccession] = useState("");
  const [saving, setSaving] = useState(false);
  const [requesting, setRequesting] = useState(false);
  const [copyTarget, setCopyTarget] = useState<BookCopyResponse | null>(null);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [startAccession, setStartAccession] = useState("");
  const [endAccession, setEndAccession] = useState("");
  const selected = copies.find((copy) => String(copy.id) === selectedId);
  const unassignedCopies = copies.filter((copy) => !copy.accessionNumber?.trim());
  const range = useMemo(() => {
    const start = parseAccession(startAccession);
    const end = parseAccession(endAccession);
    if (!start || !end || start.prefix !== end.prefix || start.digits.length !== end.digits.length || end.number < start.number) return null;
    const count = end.number - start.number + 2;
    if (count > 10000) return null;
    return Array.from({ length: count }, (_, index) => `${start.prefix}${String(start.number + index).padStart(start.digits.length, "0")}`);
  }, [startAccession, endAccession]);

  const submitRequest = async () => {
    if (!selected || selected.status !== "available") return;
    setRequesting(true);
    const result = await createBorrowRequestAction(book.id, selected.id);
    setRequesting(false);
    if (!result.success) return toast.error(result.message || "Could not request this copy.");
    toast.success(`Request submitted for ${selected.accessionNumber}.`);
    setSelectedId("");
    router.refresh();
  };
  const saveAccession = async () => {
    if (!copyTarget || !ACCESSION_PATTERN.test(accession.trim())) return toast.error("Enter a valid accession number.");
    setSaving(true);
    const result = await updateBookCopyAction(copyTarget.id, { accessionNumber: accession.trim() });
    setSaving(false);
    if (!result.success) return toast.error(result.message || "Could not update accession number.");
    toast.success(copyTarget.accessionNumber ? "Accession number updated." : "Accession number assigned to this copy.");
    setAccession("");
    setCopyTarget(null);
    router.refresh();
  };
  const assignAll = async () => {
    if (!range) return toast.error("Enter a valid range with the same prefix and numeric padding.");
    setSaving(true);
    const result = await assignAllAccessionsAction(book.id, startAccession.trim(), endAccession.trim());
    setSaving(false);
    if (!result.success) return toast.error(result.message || "Could not assign accession numbers.");
    toast.success(result.message || `Assigned ${result.data?.assigned.length || 0} accession numbers.`);
    setBulkOpen(false);
    setStartAccession("");
    setEndAccession("");
    router.refresh();
  };

  return <div className="space-y-8">
    <section className="space-y-4 rounded-xl border bg-card p-5"><h2 className="text-xl font-semibold">Book information</h2><h1 className="text-2xl font-bold">{book.title}</h1><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{fields.map(([label, key]) => { const value = book[key]; return value !== null && value !== undefined && value !== "" ? <div key={key}><p className="text-xs text-muted-foreground">{label}</p><p className="break-words text-sm">{String(value)}</p></div> : null; })}<div><p className="text-xs text-muted-foreground">Copies</p><p className="text-sm">{book.availableCopies} available / {book.totalCopies} total / {book.borrowedCopies ?? 0} borrowed</p></div></div></section>
    <section className="space-y-4"><div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl font-semibold">Physical copies</h2>{role === "librarian" && unassignedCopies.length > 0 && <Button variant="outline" onClick={() => setBulkOpen(true)}>Add Acc No to All</Button>}</div>{role === "student" && <div className="flex flex-wrap items-center gap-3"><select className="h-10 min-w-64 rounded-md border bg-background px-3 text-sm" value={selectedId} onChange={(event) => setSelectedId(event.target.value)}><option value="">Select an available accession number</option>{copies.filter((copy) => copy.accessionNumber && copy.status === "available").map((copy) => <option key={copy.id} value={copy.id}>{copy.accessionNumber}{copy.shelfNumber ? ` - Shelf ${copy.shelfNumber}` : ""}</option>)}</select><Button disabled={!selected || requesting} onClick={submitRequest}>Request This Copy</Button>{selected && <span className="text-sm">Selected: <strong>{selected.accessionNumber}</strong></span>}</div>}
      <div className="overflow-x-auto rounded-xl border bg-card"><table className="w-full text-left text-sm"><thead className="border-b bg-muted/50"><tr>{["Accession Number", "Shelf", "Status", ...(role === "librarian" ? ["Current Borrower", "Due Date", "Actions"] : [])].map((label) => <th key={label} className="px-4 py-3 font-medium">{label}</th>)}</tr></thead><tbody>{copies.filter((copy) => role === "librarian" || Boolean(copy.accessionNumber)).map((copy) => <tr key={copy.id} className="border-b last:border-0"><td className="px-4 py-3 font-mono">{copy.accessionNumber || <span className="text-muted-foreground">Not assigned</span>}</td><td className="px-4 py-3">{copy.shelfNumber || "-"}</td><td className="px-4 py-3 capitalize">{copy.status}</td>{role === "librarian" && <><td className="px-4 py-3">{copy.currentBorrowerName || "-"}</td><td className="px-4 py-3">{copy.dueDate || "-"}</td><td className="px-4 py-3"><Button size="sm" variant="outline" onClick={() => { setCopyTarget(copy); setAccession(copy.accessionNumber || ""); }}>{copy.accessionNumber ? "Edit Acc No" : "Add Acc No"}</Button></td></>}</tr>)}{copies.filter((copy) => role === "librarian" || Boolean(copy.accessionNumber)).length === 0 && <tr><td colSpan={role === "librarian" ? 6 : 3} className="px-4 py-8 text-center text-muted-foreground">No registered physical copies.</td></tr>}</tbody></table></div>
      {role === "librarian" && <><Dialog open={!!copyTarget} onOpenChange={(open) => { if (!open) { setCopyTarget(null); setAccession(""); } }}><DialogContent><DialogHeader><DialogTitle>{copyTarget?.accessionNumber ? "Edit Accession Number" : "Add Accession Number"}</DialogTitle></DialogHeader><p className="text-sm text-muted-foreground">Update existing physical copy ID {copyTarget?.id} on shelf {copyTarget?.shelfNumber || "not specified"}. This does not create a copy or change its loan history.</p><input className="h-10 w-full rounded-md border bg-background px-3" value={accession} onChange={(event) => setAccession(event.target.value)} placeholder="e.g. ACC-0200" /><DialogFooter><Button variant="outline" onClick={() => { setCopyTarget(null); setAccession(""); }}>Cancel</Button><Button disabled={saving || !ACCESSION_PATTERN.test(accession.trim())} onClick={() => void saveAccession()}>{copyTarget?.accessionNumber ? "Update" : "Save"}</Button></DialogFooter></DialogContent></Dialog><Dialog open={bulkOpen} onOpenChange={(open) => { setBulkOpen(open); if (!open) { setStartAccession(""); setEndAccession(""); } }}><DialogContent><DialogHeader><DialogTitle>Add Acc No to All</DialogTitle></DialogHeader><p className="text-sm text-muted-foreground">There are {unassignedCopies.length} unassigned copies. The sequence includes the ending number plus one (ACC-0010 to ACC-0014 generates ACC-0010 through ACC-0015). Numbers go to copies in ID order; extra copies remain unassigned.</p><div className="grid gap-3 sm:grid-cols-2"><label className="space-y-1 text-sm">Starting Accession Number<input className="h-10 w-full rounded-md border bg-background px-3" value={startAccession} onChange={(event) => setStartAccession(event.target.value)} placeholder="ACC-0010" /></label><label className="space-y-1 text-sm">Ending Accession Number<input className="h-10 w-full rounded-md border bg-background px-3" value={endAccession} onChange={(event) => setEndAccession(event.target.value)} placeholder="ACC-0014" /></label></div><div className="space-y-1 text-sm"><p>Accession numbers to assign: <strong>{range ? Math.min(range.length, unassignedCopies.length) : 0}</strong></p><p className="text-muted-foreground">Preview: {range?.slice(0, Math.min(range.length, unassignedCopies.length)).join(" → ") || "Enter a valid start and end range."}{range && range.length > unassignedCopies.length && <span> (remaining copies stay unassigned)</span>}</p></div><DialogFooter><Button variant="outline" onClick={() => setBulkOpen(false)}>Cancel</Button><Button disabled={saving || !range || unassignedCopies.length === 0} onClick={() => void assignAll()}>Assign numbers</Button></DialogFooter></DialogContent></Dialog></>}
    </section>
  </div>;
}
