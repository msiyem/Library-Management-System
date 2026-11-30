"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { createBorrowRequestAction } from "@/app/student/actions";
import { updateBookCopyAction, type BookCopyResponse } from "@/app/librarian/books/actions";
import type { BookResponse } from "@/types/book";

const fields: [string, keyof BookResponse][] = [
  ["Author", "authorName"], ["Publisher", "publisherName"], ["Category", "categoryName"], ["Edition", "edition"],
  ["Publication year", "publicationYear"], ["ISBN", "isbn"], ["Language", "language"], ["Publication place", "publicationPlace"],
  ["Volume", "volume"], ["Binding", "binding"], ["Pages", "pages"], ["Price", "price"], ["Bill details", "billDetails"],
  ["Source", "source"], ["Call number", "callNumber"], ["Book shelf", "shelfNumber"], ["Remarks", "remark"], ["Description", "description"],
];

export function BookDetailsPanel({ book, copies, role }: { book: BookResponse; copies: BookCopyResponse[]; role: "student" | "librarian" }) {
  const router = useRouter();
  const [selectedId, setSelectedId] = useState("");
  const [accession, setAccession] = useState("");
  const [saving, setSaving] = useState(false);
  const [requesting, setRequesting] = useState(false);
  const selected = copies.find((copy) => String(copy.id) === selectedId);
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
  const assignAccession = async (copy: BookCopyResponse) => {
    if (!/^[A-Za-z0-9._/-]{1,30}$/.test(accession.trim())) return toast.error("Enter a valid accession number.");
    setSaving(true);
    const result = await updateBookCopyAction(copy.id, { accessionNumber: accession.trim() });
    setSaving(false);
    if (!result.success) return toast.error(result.message || "Could not assign accession number.");
    toast.success("Accession number assigned to this copy.");
    setAccession("");
    router.refresh();
  };

  return <div className="space-y-8">
    <section className="space-y-4 rounded-xl border bg-card p-5"><h2 className="text-xl font-semibold">Book information</h2><h1 className="text-2xl font-bold">{book.title}</h1><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{fields.map(([label, key]) => { const value = book[key]; return value !== null && value !== undefined && value !== "" ? <div key={key}><p className="text-xs text-muted-foreground">{label}</p><p className="break-words text-sm">{String(value)}</p></div> : null; })}<div><p className="text-xs text-muted-foreground">Copies</p><p className="text-sm">{book.availableCopies} available / {book.totalCopies} total / {book.borrowedCopies ?? 0} borrowed</p></div></div></section>
    <section className="space-y-4"><h2 className="text-xl font-semibold">Physical copies</h2>{role === "student" && <div className="flex flex-wrap items-center gap-3"><select className="h-10 min-w-64 rounded-md border bg-background px-3 text-sm" value={selectedId} onChange={(event) => setSelectedId(event.target.value)}><option value="">Select an available accession number</option>{copies.filter((copy) => copy.accessionNumber && copy.status === "available").map((copy) => <option key={copy.id} value={copy.id}>{copy.accessionNumber}{copy.shelfNumber ? ` - Shelf ${copy.shelfNumber}` : ""}</option>)}</select><Button disabled={!selected || requesting} onClick={submitRequest}>Request This Copy</Button>{selected && <span className="text-sm">Selected: <strong>{selected.accessionNumber}</strong></span>}</div>}
      <div className="overflow-x-auto rounded-xl border bg-card"><table className="w-full text-left text-sm"><thead className="border-b bg-muted/50"><tr>{["Accession Number", "Shelf", "Status", ...(role === "librarian" ? ["Current Borrower", "Due Date", "Actions"] : [])].map((label) => <th key={label} className="px-4 py-3 font-medium">{label}</th>)}</tr></thead><tbody>{copies.filter((copy) => role === "librarian" || Boolean(copy.accessionNumber)).map((copy) => <tr key={copy.id} className="border-b last:border-0"><td className="px-4 py-3 font-mono">{copy.accessionNumber || <span className="text-muted-foreground">Not assigned</span>}</td><td className="px-4 py-3">{copy.shelfNumber || "-"}</td><td className="px-4 py-3 capitalize">{copy.status}</td>{role === "librarian" && <><td className="px-4 py-3">{copy.currentBorrowerName || "-"}</td><td className="px-4 py-3">{copy.dueDate || "-"}</td><td className="px-4 py-3">{!copy.accessionNumber && <div className="flex gap-2"><input className="h-9 w-36 rounded-md border bg-background px-2" aria-label="Accession number" value={accession} onChange={(event) => setAccession(event.target.value)} placeholder="Accession No." /><Button size="sm" disabled={saving} onClick={() => assignAccession(copy)}>Add Accession Number</Button></div>}</td></>}</tr>)}{copies.filter((copy) => role === "librarian" || Boolean(copy.accessionNumber)).length === 0 && <tr><td colSpan={role === "librarian" ? 6 : 3} className="px-4 py-8 text-center text-muted-foreground">No registered physical copies.</td></tr>}</tbody></table></div>
    </section>
  </div>;
}
