"use client";

import { useMemo, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AsyncCombobox } from "@/components/shared/async-combobox";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { createBorrowRequestAction } from "@/app/student/actions";
import {
  updateBookCopyAction,
  deleteBookCopyAction,
  assignAllAccessionsAction,
  addBookCopiesAction,
  updateBookDetailsAction,
  type BookCopyResponse,
} from "@/app/librarian/books/actions";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { BookResponse } from "@/types/book";
import type { CategoryResponse } from "@/types/category";
import type { PublisherResponse } from "@/types/publisher";
import type { AuthorResponse } from "@/types/author";

const fields: { label: string; key: keyof BookResponse; inputKey: string }[] = [
  { label: "ISBN", key: "isbn", inputKey: "isbn" },
  { label: "Author", key: "authorName", inputKey: "authorId" },
  { label: "Publisher", key: "publisherName", inputKey: "publisherId" },
  { label: "Category", key: "categoryName", inputKey: "categoryId" },
  { label: "Edition", key: "edition", inputKey: "edition" },
  {
    label: "Publication year",
    key: "publicationYear",
    inputKey: "publication_year",
  },
  { label: "Language", key: "language", inputKey: "language" },
  {
    label: "Publication place",
    key: "publicationPlace",
    inputKey: "publication_place",
  },
  { label: "Volume", key: "volume", inputKey: "volume" },
  { label: "Binding", key: "binding", inputKey: "binding" },
  { label: "Pages", key: "pages", inputKey: "pages" },
  { label: "Price", key: "price", inputKey: "price" },
  { label: "Bill details", key: "billDetails", inputKey: "bill_details" },
  { label: "Source", key: "source", inputKey: "source" },
  { label: "Call number", key: "callNumber", inputKey: "call_number" },
  { label: "Book shelf", key: "shelfNumber", inputKey: "shelf_number" },
  { label: "Remarks", key: "remark", inputKey: "remark" },
  { label: "Description", key: "description", inputKey: "description" },
];
const ACCESSION_PATTERN = /^[A-Za-z0-9._/-]{1,30}$/;
function parseAccession(value: string) {
  const match = value.trim().match(/^(.*?)(\d+)$/);
  return match
    ? { prefix: match[1], digits: match[2], number: Number(match[2]) }
    : null;
}
type NewCopyDraft = { accessionNumber: string; shelfNumber: string; acquisitionDate: string; remarks: string };
function localToday() {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function BookDetailsPanel({
  book,
  copies,
  role,
  categories = [],
  publishers = [],
  authors = [],
}: {
  book: BookResponse;
  copies: BookCopyResponse[];
  role: "student" | "librarian";
  categories?: CategoryResponse[];
  publishers?: PublisherResponse[];
  authors?: AuthorResponse[];
}) {
  const router = useRouter();
  const [selectedId, setSelectedId] = useState("");
  const [accession, setAccession] = useState("");
  const [saving, setSaving] = useState(false);
  const [requesting, setRequesting] = useState(false);
  const [copyTarget, setCopyTarget] = useState<BookCopyResponse | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<BookCopyResponse | null>(
    null,
  );
  const [deletingCopy, setDeletingCopy] = useState(false);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [addCopiesOpen, setAddCopiesOpen] = useState(false);
  const [newCopies, setNewCopies] = useState<NewCopyDraft[]>([]);
  const [startAccession, setStartAccession] = useState("");
  const [endAccession, setEndAccession] = useState("");
  const [editingBook, setEditingBook] = useState(false);
  const [bookForm, setBookForm] = useState<Record<string, string>>({});
  const [savingBook, setSavingBook] = useState(false);
  const selected = copies.find((copy) => String(copy.id) === selectedId);
  const unassignedCopies = copies.filter(
    (copy) => !copy.accessionNumber?.trim(),
  );
  const range = useMemo(() => {
    const start = parseAccession(startAccession);
    const end = parseAccession(endAccession);
    if (
      !start ||
      !end ||
      start.prefix !== end.prefix ||
      start.digits.length !== end.digits.length ||
      end.number < start.number
    )
      return null;
    const count = end.number - start.number + 2;
    if (count > 10000) return null;
    return Array.from(
      { length: count },
      (_, index) =>
        `${start.prefix}${String(start.number + index).padStart(start.digits.length, "0")}`,
    );
  }, [startAccession, endAccession]);

  const beginBookEdit = () => {
    setBookForm({
      title: book.title || "",
      isbn: book.isbn || "",
      authorId: book.authorId ? String(book.authorId) : "",
      publisherId: book.publisherId ? String(book.publisherId) : "",
      categoryId: book.categoryId ? String(book.categoryId) : "",
      edition: book.edition == null ? "" : String(book.edition),
      publication_year:
        book.publicationYear == null ? "" : String(book.publicationYear),
      language: book.language || "",
      publication_place: book.publicationPlace || "",
      volume: book.volume || "",
      binding: book.binding || "",
      pages: book.pages || "",
      price: book.price == null ? "" : String(book.price),
      bill_details: book.billDetails || "",
      source: book.source || "",
      call_number: book.callNumber || "",
      shelf_number: book.shelfNumber || "",
      remark: book.remark || "",
      description: book.description || "",
    });
    setEditingBook(true);
  };
  const saveBookDetails = async () => {
    if (!bookForm.title?.trim()) return toast.error("Title is required.");
    setSavingBook(true);
    const payload: Record<string, string | number | null> = {
      title: bookForm.title.trim(),
      isbn: bookForm.isbn.trim(),
      author_id: bookForm.authorId ? Number(bookForm.authorId) : null,
      publisher_id: bookForm.publisherId ? Number(bookForm.publisherId) : null,
      category_id: bookForm.categoryId ? Number(bookForm.categoryId) : null,
      edition: bookForm.edition,
      publication_year: bookForm.publication_year,
      language: bookForm.language,
      publication_place: bookForm.publication_place,
      volume: bookForm.volume,
      binding: bookForm.binding,
      pages: bookForm.pages,
      price: bookForm.price,
      bill_details: bookForm.bill_details,
      source: bookForm.source,
      call_number: bookForm.call_number,
      shelf_number: bookForm.shelf_number,
      remark: bookForm.remark,
      description: bookForm.description,
    };
    const result = await updateBookDetailsAction(book.id, payload);
    setSavingBook(false);
    if (!result.success)
      return toast.error(result.message || "Could not update book details.");
    toast.success("Book details updated.");
    setEditingBook(false);
    router.refresh();
  };

  const submitRequest = async () => {
    if (!selected || selected.status !== "available") return;
    setRequesting(true);
    const result = await createBorrowRequestAction(book.id, selected.id);
    setRequesting(false);
    if (!result.success)
      return toast.error(result.message || "Could not request this copy.");
    toast.success(`Request submitted for ${selected.accessionNumber}.`);
    setSelectedId("");
    router.refresh();
  };
  const saveAccession = async () => {
    if (!copyTarget || !ACCESSION_PATTERN.test(accession.trim())) return toast.error("Enter a valid accession number.");
    setSaving(true);
    const result = await updateBookCopyAction(copyTarget.id, {
      accessionNumber: accession.trim(),
    });
    setSaving(false);
    if (!result.success)
      return toast.error(
        result.message || "Could not update accession number.",
      );
    toast.success(copyTarget.accessionNumber ? "Accession number updated." : "Accession number assigned to this copy.");
    setAccession("");
    setCopyTarget(null);
    router.refresh();
  };
  const removeCopy = async () => {
    if (!deleteTarget) return;
    setDeletingCopy(true);
    const result = await deleteBookCopyAction(deleteTarget.id);
    setDeletingCopy(false);
    if (!result.success)
      return toast.error(result.message || "Could not remove physical copy.");
    toast.success(result.message || "Physical copy removed.");
    setDeleteTarget(null);
    router.refresh();
  };
  const assignAll = async () => {
    if (!range)
      return toast.error(
        "Enter a valid range with the same prefix and numeric padding.",
      );
    setSaving(true);
    const result = await assignAllAccessionsAction(
      book.id,
      startAccession.trim(),
      endAccession.trim(),
    );
    setSaving(false);
    if (!result.success)
      return toast.error(
        result.message || "Could not assign accession numbers.",
      );
    toast.success(
      result.message ||
        `Assigned ${result.data?.assigned.length || 0} accession numbers.`,
    );
    setBulkOpen(false);
    setStartAccession("");
    setEndAccession("");
    router.refresh();
  };
  const openAddCopies = () => {
    setNewCopies([{ accessionNumber: "", shelfNumber: "", acquisitionDate: localToday(), remarks: "" }]);
    setAddCopiesOpen(true);
  };
  const addCopies = async () => {
    if (newCopies.length < 1 || newCopies.length > 500) return toast.error("Add between 1 and 500 copies.");
    const copies = newCopies.map((copy) => ({ ...copy, accessionNumber: copy.accessionNumber.trim(), shelfNumber: copy.shelfNumber.trim(), remarks: copy.remarks.trim() }));
    const invalidIndex = copies.findIndex((copy) => !ACCESSION_PATTERN.test(copy.accessionNumber));
    if (invalidIndex >= 0) return toast.error(`Enter a valid accession number for copy ${invalidIndex + 1}.`);
    const seen = new Set<string>();
    for (const copy of copies) {
      const normalized = copy.accessionNumber.toLowerCase();
      if (seen.has(normalized)) return toast.error(`Accession number ${copy.accessionNumber} is repeated.`);
      seen.add(normalized);
    }
    setSaving(true);
    const result = await addBookCopiesAction(book.id, copies);
    setSaving(false);
    if (!result.success) return toast.error(result.message || "Could not add physical copies.");
    toast.success(`${copies.length} physical ${copies.length === 1 ? "copy" : "copies"} added.`);
    setAddCopiesOpen(false);
    setNewCopies([]);
    router.refresh();
  };

  return (
    <div className="space-y-8">
      <section className="overflow-hidden rounded-2xl border bg-card shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b bg-muted/20 px-5 py-4 sm:px-6">
          <div>
            <h2 className="text-lg font-semibold">Book information</h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Bibliographic details and catalog data
            </p>
          </div>
          {role === "librarian" && !editingBook && (
            <Button variant="outline" onClick={beginBookEdit}>
              Edit details
            </Button>
          )}
          {role === "librarian" && editingBook && (
            <div className="flex gap-2">
              <Button
                variant="outline"
                disabled={savingBook}
                onClick={() => setEditingBook(false)}
              >
                Cancel
              </Button>
              <Button
                disabled={savingBook || !bookForm.title?.trim()}
                onClick={() => void saveBookDetails()}
              >
                {savingBook ? "Saving..." : "Save changes"}
              </Button>
            </div>
          )}
        </div>
        <div className="space-y-5 p-5 sm:p-6">
          <div className="rounded-lg bg-muted/30 px-4 py-4 sm:px-5">
            <p className="mb-1 text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Title
            </p>
            {editingBook ? (
              <input
                className="h-11 w-full rounded-md border bg-background px-3 text-lg font-semibold"
                value={bookForm.title ?? ""}
                onChange={(event) =>
                  setBookForm((form) => ({
                    ...form,
                    title: event.target.value,
                  }))
                }
              />
            ) : (
              <h1 className="break-words text-2xl font-bold tracking-tight">
                {book.title || "Not provided"}
              </h1>
            )}
          </div>
          <div className="grid gap-x-6 gap-y-4 sm:grid-cols-2 xl:grid-cols-3">
            {fields.map(({ label, key, inputKey }) => {
              const value = book[key];
              const isMissing =
                value === null || value === undefined || value === "";
              if (role === "student" && isMissing) return null;
              let editor: ReactNode;
              if (editingBook && inputKey === "authorId")
                editor = (
                  <AsyncCombobox
                    selected={
                      authors.find(
                        (item) => String(item.id) === bookForm.authorId,
                      )
                        ? {
                            value: bookForm.authorId,
                            label: authors.find(
                              (item) => String(item.id) === bookForm.authorId,
                            )!.name,
                          }
                        : bookForm.authorId
                          ? {
                              value: bookForm.authorId,
                              label: book.authorName || "Selected author",
                            }
                          : null
                    }
                    onSelect={(option) =>
                      setBookForm((form) => ({
                        ...form,
                        authorId:
                          option?.value === "none" ? "" : option?.value || "",
                      }))
                    }
                    placeholder="Type to search authors..."
                    emptyText="No matching authors."
                    onSearch={async (query) => [
                      { value: "none", label: "Not assigned" },
                      ...authors
                        .filter((item) =>
                          item.name
                            .toLowerCase()
                            .includes(query.trim().toLowerCase()),
                        )
                        .map((item) => ({
                          value: String(item.id),
                          label: item.name,
                        })),
                    ]}
                  />
                );
              else if (editingBook && inputKey === "publisherId")
                editor = (
                  <AsyncCombobox
                    selected={
                      publishers.find(
                        (item) => String(item.id) === bookForm.publisherId,
                      )
                        ? {
                            value: bookForm.publisherId,
                            label: publishers.find(
                              (item) =>
                                String(item.id) === bookForm.publisherId,
                            )!.name,
                          }
                        : bookForm.publisherId
                          ? {
                              value: bookForm.publisherId,
                              label: book.publisherName || "Selected publisher",
                            }
                          : null
                    }
                    onSelect={(option) =>
                      setBookForm((form) => ({
                        ...form,
                        publisherId:
                          option?.value === "none" ? "" : option?.value || "",
                      }))
                    }
                    placeholder="Type to search publishers..."
                    emptyText="No matching publishers."
                    onSearch={async (query) => [
                      { value: "none", label: "Not assigned" },
                      ...publishers
                        .filter((item) =>
                          item.name
                            .toLowerCase()
                            .includes(query.trim().toLowerCase()),
                        )
                        .map((item) => ({
                          value: String(item.id),
                          label: item.name,
                        })),
                    ]}
                  />
                );
              else if (editingBook && inputKey === "categoryId")
                editor = (
                  <AsyncCombobox
                    selected={
                      categories.find(
                        (item) => String(item.id) === bookForm.categoryId,
                      )
                        ? {
                            value: bookForm.categoryId,
                            label: categories.find(
                              (item) => String(item.id) === bookForm.categoryId,
                            )!.name,
                          }
                        : bookForm.categoryId
                          ? {
                              value: bookForm.categoryId,
                              label: book.categoryName || "Selected category",
                            }
                          : null
                    }
                    onSelect={(option) =>
                      setBookForm((form) => ({
                        ...form,
                        categoryId:
                          option?.value === "none" ? "" : option?.value || "",
                      }))
                    }
                    placeholder="Type to search categories..."
                    emptyText="No matching categories."
                    onSearch={async (query) => [
                      { value: "none", label: "Not assigned" },
                      ...categories
                        .filter((item) =>
                          item.name
                            .toLowerCase()
                            .includes(query.trim().toLowerCase()),
                        )
                        .map((item) => ({
                          value: String(item.id),
                          label: item.name,
                        })),
                    ]}
                  />
                );
              else if (editingBook)
                editor = (
                  <input
                    className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                    type={inputKey === "price" ? "number" : "text"}
                    step={inputKey === "price" ? "0.01" : undefined}
                    value={bookForm[inputKey] ?? ""}
                    onChange={(event) =>
                      setBookForm((form) => ({
                        ...form,
                        [inputKey]: event.target.value,
                      }))
                    }
                  />
                );
              return (
                <div key={inputKey} className="min-w-0 py-1">
                  <p className="mb-1.5 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    {label}
                  </p>
                  {editingBook ? (
                    editor
                  ) : (
                    <p className="whitespace-pre-wrap break-words text-sm leading-6">
                      {isMissing ? (
                        <span className="italic text-muted-foreground">
                          Not provided
                        </span>
                      ) : (
                        String(value)
                      )}
                    </p>
                  )}
                </div>
              );
            })}
            <div className="rounded-xl border bg-muted/10 p-3.5 sm:col-span-2 xl:col-span-3">
              <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Inventory summary
              </p>
              <div className="flex flex-wrap gap-2">
                <span className="rounded-full bg-emerald-100 px-3 py-1 text-sm font-medium text-emerald-800">
                  {book.availableCopies} available
                </span>
                <span className="rounded-full bg-slate-100 px-3 py-1 text-sm font-medium text-slate-700">
                  {book.totalCopies} total
                </span>
                <span className="rounded-full bg-amber-100 px-3 py-1 text-sm font-medium text-amber-800">
                  {book.borrowedCopies ?? 0} borrowed
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-semibold">Physical copies</h2>
          {role === "librarian" && <div className="flex flex-wrap gap-2">
            <Button onClick={openAddCopies}>Add copy</Button>
            {unassignedCopies.length > 0 && <Button variant="outline" onClick={() => setBulkOpen(true)}>Add Acc No to All</Button>}
          </div>}
        </div>
        {role === "student" && (
          <div className="flex flex-wrap items-center gap-3">
            <select
              className="h-10 min-w-64 rounded-md border bg-background px-3 text-sm"
              value={selectedId}
              onChange={(event) => setSelectedId(event.target.value)}
            >
              <option value="">Select an available accession number</option>
              {copies
                .filter(
                  (copy) => copy.accessionNumber && copy.status === "available",
                )
                .map((copy) => (
                  <option key={copy.id} value={copy.id}>
                    {copy.accessionNumber}
                    {copy.shelfNumber ? ` - Shelf ${copy.shelfNumber}` : ""}
                  </option>
                ))}
            </select>
            <Button disabled={!selected || requesting} onClick={submitRequest}>
              Request This Copy
            </Button>
            {selected && (
              <span className="text-sm">
                Selected: <strong>{selected.accessionNumber}</strong>
              </span>
            )}
          </div>
        )}
        <div className="overflow-x-auto rounded-xl border bg-card">
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-muted/50">
              <tr>
                {[
                  "Accession Number",
                  "Shelf",
                  "Status",
                  ...(role === "librarian"
                    ? ["Current Borrower", "Due Date", "Actions"]
                    : []),
                ].map((label) => (
                  <th key={label} className="px-4 py-3 font-medium">
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {copies
                .filter(
                  (copy) =>
                    role === "librarian" || Boolean(copy.accessionNumber),
                )
                .map((copy) => (
                  <tr key={copy.id} className="border-b last:border-0">
                    <td className="px-4 py-3 font-mono">
                      {copy.accessionNumber || (
                        <span className="text-muted-foreground">
                          Not assigned
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">{copy.shelfNumber || "-"}</td>
                    <td className="px-4 py-3 capitalize">{copy.status}</td>
                    {role === "librarian" && (
                      <>
                        <td className="px-4 py-3">
                          {copy.currentBorrowerName || "-"}
                        </td>
                        <td className="px-4 py-3">{copy.dueDate || "-"}</td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setCopyTarget(copy);
                                setAccession(copy.accessionNumber || "");
                              }}
                            >
                              {copy.accessionNumber ? "Edit Acc No" : "Add Acc No"}
                            </Button>
                            <Button
                              size="icon"
                              variant="ghost"
                              className="size-8 text-destructive hover:text-destructive"
                              title="Delete or archive copy"
                              aria-label={`Delete or archive copy ${copy.accessionNumber || copy.id}`}
                              disabled={copy.status === "borrowed"}
                              onClick={() => setDeleteTarget(copy)}
                            >
                              <Trash2 className="size-4" />
                            </Button>
                          </div>
                        </td>
                      </>
                    )}
                  </tr>
                ))}
              {copies.filter(
                (copy) => role === "librarian" || Boolean(copy.accessionNumber),
              ).length === 0 && (
                <tr>
                  <td
                    colSpan={role === "librarian" ? 6 : 3}
                    className="px-4 py-8 text-center text-muted-foreground"
                  >
                    No registered physical copies.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        {role === "librarian" && (
          <>
            <Dialog open={addCopiesOpen} onOpenChange={setAddCopiesOpen}>
              <DialogContent className="max-h-[90vh] max-w-4xl overflow-y-auto">
                <div className="flex items-center justify-between gap-3 pr-8">
                  <DialogHeader><DialogTitle>Physical copies and accession numbers</DialogTitle></DialogHeader>
                  <Button type="button" variant="outline" onClick={() => setNewCopies((rows) => [...rows, { accessionNumber: "", shelfNumber: "", acquisitionDate: localToday(), remarks: "" }])}>Add copy</Button>
                </div>
                <DialogDescription>Add one or more physical copies. Each copy needs a unique accession number; acquisition dates default to today and can be changed.</DialogDescription>
                <div className="space-y-3">
                  {newCopies.map((copy, index) => (
                    <div key={index} className="grid grid-cols-1 items-end gap-2 sm:grid-cols-[1fr_1fr_1.15fr_auto]">
                      <label className="space-y-1 text-sm">Accession No. {index + 1} <span className="text-destructive">*</span><input className="h-10 w-full rounded-md border bg-background px-3" value={copy.accessionNumber} onChange={(event) => setNewCopies((rows) => rows.map((row, rowIndex) => rowIndex === index ? { ...row, accessionNumber: event.target.value } : row))} placeholder="Enter text here" maxLength={30} /></label>
                      <label className="space-y-1 text-sm">Shelf<input className="h-10 w-full rounded-md border bg-background px-3" value={copy.shelfNumber} onChange={(event) => setNewCopies((rows) => rows.map((row, rowIndex) => rowIndex === index ? { ...row, shelfNumber: event.target.value } : row))} placeholder="Enter text here" maxLength={50} /></label>
                      <label className="space-y-1 text-sm">Acquisition date<input className="h-10 w-full rounded-md border bg-background px-3" type="date" value={copy.acquisitionDate} onChange={(event) => setNewCopies((rows) => rows.map((row, rowIndex) => rowIndex === index ? { ...row, acquisitionDate: event.target.value } : row))} /></label>
                      <Button type="button" variant="ghost" disabled={newCopies.length === 1} onClick={() => setNewCopies((rows) => rows.filter((_, rowIndex) => rowIndex !== index))}>Remove</Button>
                    </div>
                  ))}
                </div>
                <DialogFooter><Button variant="outline" onClick={() => setAddCopiesOpen(false)}>Cancel</Button><Button disabled={saving || newCopies.some((copy) => !copy.accessionNumber.trim())} onClick={() => void addCopies()}>Add {newCopies.length} {newCopies.length === 1 ? "copy" : "copies"}</Button></DialogFooter>
              </DialogContent>
            </Dialog>
            <Dialog
              open={!!copyTarget}
              onOpenChange={(open) => {
                if (!open) {
                  setCopyTarget(null);
                  setAccession("");
                }
              }}
            >
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>{copyTarget?.accessionNumber ? "Edit Accession Number" : "Add Accession Number"}</DialogTitle>
                </DialogHeader>
                <DialogDescription>
                  Update existing physical copy ID{" "}
                  {copyTarget?.id} on shelf{" "}
                  {copyTarget?.shelfNumber || "not specified"}. This does not
                  create a copy or change its loan history.
                </DialogDescription>
                <input
                  className="h-10 w-full rounded-md border bg-background px-3"
                  value={accession}
                  onChange={(event) => setAccession(event.target.value)}
                  placeholder="e.g. ACC-0200"
                />
                <DialogFooter>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setCopyTarget(null);
                      setAccession("");
                    }}
                  >
                    Cancel
                  </Button>
                  <Button
                    disabled={
                      saving || !ACCESSION_PATTERN.test(accession.trim())
                    }
                    onClick={() => void saveAccession()}
                  >
                    {copyTarget?.accessionNumber ? "Update" : "Save"}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
            <Dialog
              open={bulkOpen}
              onOpenChange={(open) => {
                setBulkOpen(open);
                if (!open) {
                  setStartAccession("");
                  setEndAccession("");
                }
              }}
            >
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Add Acc No to All</DialogTitle>
                </DialogHeader>
                <DialogDescription>
                  There are {unassignedCopies.length} unassigned copies. The
                  sequence includes the ending number plus one (ACC-0010 to
                  ACC-0014 generates ACC-0010 through ACC-0015). Numbers go to
                  copies in ID order; extra copies remain unassigned.
                </DialogDescription>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="space-y-1 text-sm">
                    Starting Accession Number
                    <input
                      className="h-10 w-full rounded-md border bg-background px-3"
                      value={startAccession}
                      onChange={(event) =>
                        setStartAccession(event.target.value)
                      }
                      placeholder="ACC-0010"
                    />
                  </label>
                  <label className="space-y-1 text-sm">
                    Ending Accession Number
                    <input
                      className="h-10 w-full rounded-md border bg-background px-3"
                      value={endAccession}
                      onChange={(event) => setEndAccession(event.target.value)}
                      placeholder="ACC-0014"
                    />
                  </label>
                </div>
                <div className="space-y-1 text-sm">
                  <p>
                    Accession numbers to assign:{" "}
                    <strong>
                      {range
                        ? Math.min(range.length, unassignedCopies.length)
                        : 0}
                    </strong>
                  </p>
                  <p className="text-muted-foreground">
                    Preview:{" "}
                    {range
                      ?.slice(
                        0,
                        Math.min(range.length, unassignedCopies.length),
                      )
                      .join(" ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ ") ||
                      "Enter a valid start and end range."}
                    {range && range.length > unassignedCopies.length && (
                      <span> (remaining copies stay unassigned)</span>
                    )}
                  </p>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setBulkOpen(false)}>
                    Cancel
                  </Button>
                  <Button
                    disabled={saving || !range || unassignedCopies.length === 0}
                    onClick={() => void assignAll()}
                  >
                    Assign numbers
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
            <ConfirmDialog
              open={!!deleteTarget}
              onOpenChange={(open) => !open && setDeleteTarget(null)}
              onConfirm={() => void removeCopy()}
              loading={deletingCopy}
              title="Remove physical copy?"
              description={`Copy ${deleteTarget?.accessionNumber || deleteTarget?.id} will be permanently deleted if it has no loan history. Copies with history will be archived to preserve records. Return active loans before removing a copy.`}
              confirmLabel="Remove copy"
              variant="destructive"
            />
          </>
        )}
      </section>
    </div>
  );
}
