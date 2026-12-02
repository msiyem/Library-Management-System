"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Archive, BookOpen, Pencil, Plus, Copy } from "lucide-react";
// import { Trash2 } from "lucide-react"; // Re-enable with the permanent delete control.

import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { AvailabilityBadge } from "@/components/shared/availability-badge";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { assetUrl } from "@/lib/const";
import { BookFormDialog } from "./book-form-dialog";
import { deleteBookAction, setBookActiveAction } from "./actions";
import type { BookResponse } from "@/types/book";
import type { CategoryResponse } from "@/types/category";
import type { PublisherResponse } from "@/types/publisher";
import type { AuthorResponse } from "@/types/author";
import { BookCsvUploadDialog } from "./book-csv-upload-dialog";
import { BookCopiesDialog } from "./book-copies-dialog";

interface BookManagementTableProps {
  books: BookResponse[];
  categories: CategoryResponse[];
  publishers: PublisherResponse[];
  authors: AuthorResponse[];
  archiveMode?: boolean;
}

export function BookManagementTable({ books, categories, publishers, authors, archiveMode = false }: BookManagementTableProps) {
  const router = useRouter();
  const [formOpen, setFormOpen] = useState(false);
  const [csvOpen, setCsvOpen] = useState(false);
  const [editing, setEditing] = useState<BookResponse | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<BookResponse | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [copyBook, setCopyBook] = useState<BookResponse | null>(null);

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const openCreate2 = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const openEdit = (book: BookResponse) => {
    setEditing(book);
    setFormOpen(true);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const result = await deleteBookAction(deleteTarget.id);
      if (result.success) {
        toast.success(result.message || "Book removed from the active catalog.");
        setDeleteTarget(null);
        router.refresh();
      } else {
        toast.error(result.message || "Failed to delete book.");
      }
    } catch (error) {
      console.error("Unexpected error while deleting book:", error);
      toast.error(error instanceof Error ? error.message : "Something went wrong. Please try again.");
    } finally {
      setDeleting(false);
    }
  };

  const handleRestore = async (book: BookResponse) => {
    const result = await setBookActiveAction(book.id, true);
    if (!result.success) return toast.error(result.message || "Failed to restore book.");
    toast.success(result.message || "Book restored to the active catalog.");
    router.refresh();
  };

  return (
    <div className="space-y-4">
      {!archiveMode && <div className="flex justify-end gap-2">
        <Button className="gap-1.5" onClick={() => setCsvOpen(true)}>
          <Plus className="size-4" />
          Add Book from CSV
        </Button>

        <Button className="gap-1.5" onClick={openCreate}>
          <Plus className="size-4" />
          Add Book
        </Button>
      </div>}

      {books.length === 0 ? (
        <div className="rounded-xl border border-dashed p-12 text-center text-sm text-muted-foreground">
          No books in the catalog yet.
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Book</TableHead>
                <TableHead>ISBN</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Copies</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-24 text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {books.map((book) => {
                const cover = assetUrl(book.coverImage);
                return (
                  <TableRow key={book.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className="relative size-10 shrink-0 overflow-hidden rounded bg-muted">
                          {cover ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={cover} alt={book.title} className="h-full w-full object-cover" />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center">
                              <BookOpen className="size-4 text-muted-foreground/50" />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-medium">{book.title}</p>
                          <p className="truncate text-xs text-muted-foreground">{book.authorName ?? "Unknown author"}</p>
                          {book.edition && <p className="truncate text-xs font-medium text-muted-foreground">Edition: {book.edition}</p>}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">{book.isbn || "—"}</TableCell>
                    <TableCell className="text-muted-foreground">{book.categoryName ?? "-"}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {book.availableCopies}/{book.totalCopies}
                      <p className="text-xs">{book.borrowedCopies ?? 0} borrowed</p>
                      {!!book.legacyUntrackedCopies && <p className="max-w-40 text-xs text-amber-700">{book.legacyUntrackedAvailableCopies ?? 0} legacy copy/copies need accession registration.</p>}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        {book.isActive ? <AvailabilityBadge availableCopies={book.availableCopies} /> : <>
                          <span className="text-xs font-medium text-muted-foreground">Archived</span>
                          <Button variant="outline" size="sm" onClick={() => void handleRestore(book)}>Restore</Button>
                        </>}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button asChild variant="ghost" size="sm"><Link href={`/librarian/books/${book.id}`}>View</Link></Button>
                        {/* <Button variant="ghost" size="icon" className="size-8" title="Manage physical copies" onClick={() => setCopyBook(book)}><Copy className="size-3.5" /></Button> */}
                        {/* <Button variant="ghost" size="icon" className="size-8" onClick={() => openEdit(book)}>
                        <Pencil className="size-3.5" />
                        </Button> */}
                        {!archiveMode && <Button
                          variant="ghost"
                          size="icon"
                          className="size-8 text-destructive hover:text-destructive"
                          title="Archive book"
                          aria-label={`Archive ${book.title}`}
                          onClick={() => setDeleteTarget(book)}
                        >
                          <Archive className="size-3.5" />
                        </Button>}
                        {/* Permanent delete control, intentionally disabled for now:
                        {archiveMode && <Button
                          variant="ghost"
                          size="icon"
                          className="size-8 text-destructive hover:text-destructive"
                          title="Permanently delete archived book"
                          aria-label={`Permanently delete ${book.title}`}
                          onClick={() => setDeleteTarget(book)}
                        >
                          <Trash2 className="size-3.5" />
                        </Button>}
                        */}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}

      {!archiveMode && formOpen && (
        <BookFormDialog
          open={formOpen}
          onOpenChange={setFormOpen}
          book={editing}
          categories={categories}
          publishers={publishers}
          authors={authors}
        />
      )}

      {!archiveMode && <BookCsvUploadDialog
        open={csvOpen}
        onOpenChange={setCsvOpen}
      />}

      <BookCopiesDialog book={copyBook} open={!!copyBook} onOpenChange={(open) => !open && setCopyBook(null)} />

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        variant="destructive"
        title={archiveMode ? "Permanently delete book?" : "Archive book?"}
        description={archiveMode
          ? deleteTarget?.borrowedCopies
            ? `One or more copies of "${deleteTarget.title}" are currently borrowed, so permanent deletion will be blocked. Return all copies first. Historical transaction records also prevent permanent deletion.`
            : `Permanently remove "${deleteTarget?.title}" and its copies? Existing borrowing history will be preserved; if transaction history exists, deletion will be blocked.`
          : `Move "${deleteTarget?.title}" to the Archive? Its book details, copies, accession numbers, requests, and borrowing history will be preserved.`}
        confirmLabel={archiveMode ? "Permanently delete" : "Archive"}
      />
    </div>
  );
}
