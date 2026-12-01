"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { BookPlus, Loader2, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { AsyncCombobox, type ComboboxOption } from "@/components/shared/async-combobox";
import TextInput from "@/components/app_inputs/text_input";
import { getBooks } from "@/actions/book-actions";
import { searchStudentsAction } from "@/actions/student-actions";
import { issueBookAction } from "./actions";
import { getBookCopiesAction, type BookCopyResponse } from "../books/actions";
import { todayIsoDate } from "@/lib/utils";

export function IssueBookDialog() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [student, setStudent] = useState<ComboboxOption | null>(null);
  const [book, setBook] = useState<ComboboxOption | null>(null);
  const [issueDate, setIssueDate] = useState(todayIsoDate());
  const [copies, setCopies] = useState<BookCopyResponse[]>([]);
  const [copyId, setCopyId] = useState("");
  const [issuing, setIssuing] = useState(false);

  const searchStudents = async (query: string): Promise<ComboboxOption[]> => {
    const students = await searchStudentsAction(query);
    return students.map((s) => ({ value: String(s.id), label: s.name, description: s.email }));
  };

  const searchBooks = async (query: string): Promise<ComboboxOption[]> => {
    const result = await getBooks({ q: query, availability: "available", limit: 10 });
    if (!result.success || !result.data) return [];
    return result.data.items.map((b) => ({
      value: String(b.id),
      label: b.title,
      description: `${b.isbn || "No ISBN"} - ${Math.max(0, b.availableCopies - (b.legacyUntrackedAvailableCopies || 0))} registered copies available`,
    }));
  };

  const reset = () => {
    setStudent(null);
    setBook(null);
    setIssueDate(todayIsoDate());
    setCopies([]);
    setCopyId("");
  };

  const selectBook = async (option: ComboboxOption | null) => {
    setBook(option);
    setCopyId("");
    if (!option) { setCopies([]); return; }
    const result = await getBookCopiesAction(Number(option.value), "available");
    const availableCopies = result.success ? result.data || [] : [];
    setCopies(availableCopies.length > 1 ? availableCopies.slice(0, -1) : []);
  };

  const handleIssue = async () => {
    if (!student || !book || !copyId) {
      toast.error("Please select a student, book, and physical copy.");
      return;
    }
    if (!issueDate) {
      toast.error("Please select an issue date.");
      return;
    }
    if (issueDate > todayIsoDate()) {
      toast.error("Issue date cannot be in the future.");
      return;
    }

    setIssuing(true);
    try {
      const result = await issueBookAction({
        bookId: Number(book.value),
        bookCopyId: Number(copyId),
        studentId: Number(student.value),
        issueDate,
      });
      if (result.success) {
        toast.success(`"${book.label}" issued to ${student.label}.`);
        setOpen(false);
        reset();
        router.refresh();
      } else {
        toast.error(result.message || "Failed to issue book.");
      }
    } catch (error) {
      console.error("Unexpected error while issuing book:", error);
      toast.error(error instanceof Error ? error.message : "Something went wrong. Please try again.");
    } finally {
      setIssuing(false);
    }
  };

  return (
    <>
      <Button className="gap-1.5" onClick={() => setOpen(true)}>
        <Plus className="size-4" />
        Issue Book
      </Button>

      <Dialog
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) reset();
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <BookPlus className="size-5" />
              Issue Book
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div>
              <label className="mb-1 block text-sm font-medium">Student</label>
              <AsyncCombobox
                placeholder="Search student by name or email..."
                selected={student}
                onSelect={setStudent}
                onSearch={searchStudents}
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Book</label>
              <AsyncCombobox
                placeholder="Search available book..."
                selected={book}
                onSelect={selectBook}
                onSearch={searchBooks}
              />
            </div>
            {book && <div><label className="mb-1 block text-sm font-medium">Physical copy</label>{copies.length === 0 && <p className="mb-2 text-sm text-muted-foreground">The library must keep one copy available, so this book cannot be issued right now.</p>}<AsyncCombobox key={book.value} placeholder="Type to search accession number..." emptyText="No matching copies found." selected={copies.find((copy) => String(copy.id) === copyId) ? { value: copyId, label: copies.find((copy) => String(copy.id) === copyId)?.accessionNumber || "Copy", description: copies.find((copy) => String(copy.id) === copyId)?.shelfNumber ? `Shelf ${copies.find((copy) => String(copy.id) === copyId)?.shelfNumber}` : undefined } : null} onSelect={(option) => setCopyId(option?.value || "")} onSearch={async (query) => copies.filter((copy) => copy.accessionNumber?.toLowerCase().includes(query.trim().toLowerCase())).map((copy) => ({ value: String(copy.id), label: copy.accessionNumber || "Copy", description: copy.shelfNumber ? `Shelf ${copy.shelfNumber}` : undefined }))} /></div>}
            <TextInput id="issueDate" type="date" label="Issue Date" required value={issueDate} onChange={setIssueDate} />
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)} disabled={issuing}>
              Cancel
            </Button>
            <Button onClick={handleIssue} disabled={issuing || !student || !book || !copyId}>
              {issuing ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />}
              {issuing ? "Issuing..." : "Issue Book"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
