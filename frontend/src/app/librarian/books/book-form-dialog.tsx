"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { BookOpen, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetFooter,
} from "@/components/ui/sheet";
import { ScrollArea } from "@/components/ui/scroll-area";
import TextInput from "@/components/app_inputs/text_input";
import { DefaultSelect } from "@/components/app_inputs/DefaultSelect";
import { assetUrl } from "@/lib/const";
import { createBookAction, updateBookAction } from "./actions";
import type { BookResponse } from "@/types/book";
import type { CategoryResponse } from "@/types/category";
import type { PublisherResponse } from "@/types/publisher";
import type { AuthorResponse } from "@/types/author";

interface BookFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  book: BookResponse | null;
  categories: CategoryResponse[];
  publishers: PublisherResponse[];
  authors: AuthorResponse[];
}

const emptyForm = {
  isbn: "",
  title: "",
  authorId: "",
  publisherId: "",
  categoryId: "",
  edition: "",
  language: "English",
  shelfNumber: "",
  totalCopies: "1",
  description: "",
};

export function BookFormDialog({ open, onOpenChange, book, categories, publishers, authors }: BookFormDialogProps) {
  const router = useRouter();
  const coverRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState(() =>
    book
      ? {
          isbn: book.isbn,
          title: book.title,
          authorId: book.authorId ? String(book.authorId) : "",
          publisherId: book.publisherId ? String(book.publisherId) : "",
          categoryId: book.categoryId ? String(book.categoryId) : "",
          edition: book.edition ?? "",
          language: book.language ?? "English",
          shelfNumber: book.shelfNumber ?? "",
          totalCopies: String(book.totalCopies),
          description: book.description ?? "",
        }
      : emptyForm,
  );
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

  const isEditing = !!book;
  const existingCover = assetUrl(book?.coverImage);

  const handleSave = async () => {
    if (!form.isbn.trim() || !form.title.trim()) {
      toast.error("ISBN and title are required.");
      return;
    }

    setSaving(true);
    try {
      const formData = new FormData();
      if (!isEditing) formData.append("isbn", form.isbn.trim());
      formData.append("title", form.title.trim());
      if (form.authorId) formData.append("author_id", form.authorId);
      if (form.publisherId) formData.append("publisher_id", form.publisherId);
      if (form.categoryId) formData.append("category_id", form.categoryId);
      if (form.edition.trim()) formData.append("edition", form.edition.trim());
      if (form.language.trim()) formData.append("language", form.language.trim());
      if (form.shelfNumber.trim()) formData.append("shelf_number", form.shelfNumber.trim());
      formData.append("total_copies", form.totalCopies || "1");
      if (form.description.trim()) formData.append("description", form.description.trim());
      if (coverFile) formData.append("cover_image", coverFile);

      const result = isEditing ? await updateBookAction(book.id, formData) : await createBookAction(formData);

      if (result.success) {
        toast.success(`Book ${isEditing ? "updated" : "created"} successfully.`);
        onOpenChange(false);
        router.refresh();
      } else {
        toast.error(result.message || `Failed to ${isEditing ? "update" : "create"} book.`);
      }
    } catch (error) {
      console.error("Unexpected error while saving book:", error);
      toast.error(error instanceof Error ? error.message : "Something went wrong. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full sm:max-w-xl">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            <BookOpen className="size-5" />
            {isEditing ? "Edit Book" : "Add Book"}
          </SheetTitle>
        </SheetHeader>

        <ScrollArea className="min-h-0 flex-1 px-4">
          <div className="grid gap-4 pb-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <TextInput
                id="isbn"
                label="ISBN"
                required
                disabled={isEditing}
                value={form.isbn}
                onChange={(value) => setForm({ ...form, isbn: value })}
              />
              <TextInput
                id="shelfNumber"
                label="Shelf Number"
                value={form.shelfNumber}
                onChange={(value) => setForm({ ...form, shelfNumber: value })}
              />
            </div>

            <TextInput
              id="title"
              label="Title"
              required
              value={form.title}
              onChange={(value) => setForm({ ...form, title: value })}
            />

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-sm font-medium">Author</label>
                <DefaultSelect
                  value={form.authorId || "none"}
                  onValueChange={(value) => setForm({ ...form, authorId: value === "none" ? "" : value })}
                  className="w-full"
                  options={[{ label: "None", value: "none" }, ...authors.map((a) => ({ label: a.name, value: String(a.id) }))]}
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">Category</label>
                <DefaultSelect
                  value={form.categoryId || "none"}
                  onValueChange={(value) => setForm({ ...form, categoryId: value === "none" ? "" : value })}
                  className="w-full"
                  options={[{ label: "None", value: "none" }, ...categories.map((c) => ({ label: c.name, value: String(c.id) }))]}
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">Publisher</label>
                <DefaultSelect
                  value={form.publisherId || "none"}
                  onValueChange={(value) => setForm({ ...form, publisherId: value === "none" ? "" : value })}
                  className="w-full"
                  options={[{ label: "None", value: "none" }, ...publishers.map((p) => ({ label: p.name, value: String(p.id) }))]}
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <TextInput
                id="edition"
                label="Edition"
                value={form.edition}
                onChange={(value) => setForm({ ...form, edition: value })}
              />
              <TextInput
                id="language"
                label="Language"
                value={form.language}
                onChange={(value) => setForm({ ...form, language: value })}
              />
              <TextInput
                id="totalCopies"
                label="Total Copies"
                type="number"
                required
                value={form.totalCopies}
                onChange={(value) => setForm({ ...form, totalCopies: value })}
              />
            </div>

            <TextInput
              id="description"
              label="Description"
              textArea
              value={form.description}
              onChange={(value) => setForm({ ...form, description: value })}
            />

            <div>
              <label className="mb-1 block text-sm font-medium">Book Cover (optional)</label>
              <div className="flex items-center gap-3">
                {(coverFile || existingCover) && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={coverFile ? URL.createObjectURL(coverFile) : existingCover}
                    alt="Cover preview"
                    className="size-16 rounded object-cover"
                  />
                )}
                <Button type="button" variant="outline" size="sm" onClick={() => coverRef.current?.click()}>
                  {coverFile ? coverFile.name : existingCover ? "Replace Cover" : "Upload Cover"}
                </Button>
              </div>
              <input
                ref={coverRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => setCoverFile(e.target.files?.[0] ?? null)}
              />
            </div>
          </div>
        </ScrollArea>

        <SheetFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving && <Loader2 className="size-4 animate-spin" />}
            {saving ? "Saving..." : isEditing ? "Save Changes" : "Create Book"}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
