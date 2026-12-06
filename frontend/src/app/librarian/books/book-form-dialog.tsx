"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { BookOpen, Check, ChevronsUpDown, Loader2 } from "lucide-react";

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

interface FormState {
  isbn: string;
  title: string;

  authorId: string;
  authorName: string;

  categoryId: string;
  categoryName: string;

  publisherId: string;
  publisherName: string;

  edition: string;
  volume: string;
  series: string;
  language: string;

  publicationPlace: string;
  publicationYear: string;
  binding: string;
  pages: string;

  price: string;
  billDetails: string;
  source: string;

  callNumber: string;
  remark: string;

  totalCopies: string;
  description: string;
}

const emptyForm: FormState = {
  isbn: "",
  title: "",

  authorId: "",
  authorName: "",

  categoryId: "",
  categoryName: "",

  publisherId: "",
  publisherName: "",

  edition: "",
  volume: "",
  series: "",
  language: "English",

  publicationPlace: "",
  publicationYear: "",
  binding: "",
  pages: "",

  price: "",
  billDetails: "",
  source: "",

  callNumber: "",
  remark: "",

  totalCopies: "1",
  description: "",
};

const ADD_BOOK_DRAFT_KEY = "library:add-book-draft:v1";
const emptyCopyRows = () => [{ accessionNumber: "", shelfNumber: "", acquisitionDate: "" }];

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function getInitialForm(
  book: BookResponse | null,
  categories: CategoryResponse[],
  publishers: PublisherResponse[],
  authors: AuthorResponse[],
): FormState {
  if (!book) {
    return { ...emptyForm };
  }

  const author = authors.find(
    (item) => String(item.id) === String(book.authorId),
  );

  const category = categories.find(
    (item) => String(item.id) === String(book.categoryId),
  );

  const publisher = publishers.find(
    (item) => String(item.id) === String(book.publisherId),
  );

  const bookData = book as BookResponse & {
    volume?: string | number | null;
    series?: string | null;
    publicationPlace?: string | null;
    publicationYear?: string | number | null;
    binding?: string | null;
    pages?: string | null;
    price?: string | number | null;
    billDetails?: string | null;
    source?: string | null;
    callNumber?: string | null;
    remark?: string | null;
  };

  return {
    isbn: book.isbn ?? "",
    title: book.title ?? "",

    authorId: book.authorId ? String(book.authorId) : "",
    authorName: author?.name ?? "",

    categoryId: book.categoryId ? String(book.categoryId) : "",
    categoryName: category?.name ?? "",

    publisherId: book.publisherId ? String(book.publisherId) : "",
    publisherName: publisher?.name ?? "",

    edition: book.edition ?? "",

    volume:
      bookData.volume !== null && bookData.volume !== undefined
        ? String(bookData.volume)
        : "",
    series: bookData.series ?? "",

    language: book.language ?? "English",

    publicationPlace: bookData.publicationPlace ?? "",

    publicationYear:
      bookData.publicationYear !== null &&
      bookData.publicationYear !== undefined
        ? String(bookData.publicationYear)
        : "",

    binding: bookData.binding ?? "",
    pages: bookData.pages ?? "",

    price:
      bookData.price !== null && bookData.price !== undefined
        ? String(bookData.price)
        : "",

    billDetails: bookData.billDetails ?? "",
    source: bookData.source ?? "",

    callNumber: bookData.callNumber ?? "",


    remark: bookData.remark ?? "",

    totalCopies: String(book.totalCopies ?? 1),

    description: book.description ?? "",
  };
}

/* -------------------------------------------------------------------------- */
/* Searchable Input                                                           */
/* -------------------------------------------------------------------------- */

interface SearchOption {
  id: string;
  label: string;
}

interface SearchableInputProps {
  label: string;
  placeholder?: string;
  value: string;
  options: SearchOption[];
  onChange: (value: string) => void;
  onSelect: (option: SearchOption) => void;
}

function SearchableInput({
  label,
  placeholder,
  value,
  options,
  onChange,
  onSelect,
}: SearchableInputProps) {
  const [focused, setFocused] = useState(false);

  const filteredOptions = useMemo(() => {
    const search = value.trim().toLowerCase();

    if (!search) {
      return options.slice(0, 8);
    }

    return options
      .filter((option) =>
        option.label.toLowerCase().includes(search),
      )
      .slice(0, 8);
  }, [options, value]);

  const showSuggestions =
    focused &&
    filteredOptions.length > 0 &&
    value.trim().length > 0;

  return (
    <div className="relative">
      <label className="mb-1 block text-sm font-medium">
        {label}
      </label>

      <div className="relative">
        <input
          value={value}
          placeholder={placeholder}
          onChange={(event) => onChange(event.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => {
            setTimeout(() => setFocused(false), 150);
          }}
          className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 pr-9 text-sm outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/20"
        />

        <ChevronsUpDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
      </div>

      {showSuggestions && (
        <div className="absolute z-50 mt-1 max-h-56 w-full overflow-auto rounded-md border bg-popover p-1 text-popover-foreground shadow-md">
          {filteredOptions.map((option) => (
            <button
              key={option.id}
              type="button"
              className="flex w-full items-center gap-2 rounded-sm px-3 py-2 text-left text-sm hover:bg-accent hover:text-accent-foreground"
              onMouseDown={(event) => {
                event.preventDefault();

                onSelect(option);
                setFocused(false);
              }}
            >
              <Check
                className={`size-4 ${
                  option.label === value
                    ? "opacity-100"
                    : "opacity-0"
                }`}
              />

              <span className="truncate">
                {option.label}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Main Component                                                             */
/* -------------------------------------------------------------------------- */

export function BookFormDialog({
  open,
  onOpenChange,
  book,
  categories,
  publishers,
  authors,
}: BookFormDialogProps) {
  const router = useRouter();
  const coverRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState<FormState>(() =>
    getInitialForm(
      book,
      categories,
      publishers,
      authors,
    ),
  );

  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [copyRows, setCopyRows] = useState(emptyCopyRows);
  const [draftReady, setDraftReady] = useState(false);

  const isEditing = !!book;

  const existingCover = assetUrl(book?.coverImage);

  /* ------------------------------------------------------------------------ */
  /* Reset form when opening another book                                     */
  /* ------------------------------------------------------------------------ */

  useEffect(() => {
    if (open) {
      setCoverFile(null);
      if (book) {
        setForm(getInitialForm(book, categories, publishers, authors));
        setCopyRows(emptyCopyRows());
        setDraftReady(false);
        return;
      }

      let savedDraft: { form?: Partial<FormState>; copyRows?: unknown } = {};
      try {
        const serializedDraft = window.localStorage.getItem(ADD_BOOK_DRAFT_KEY);
        if (serializedDraft) {
          const parsedDraft = JSON.parse(serializedDraft);
          if (parsedDraft && typeof parsedDraft === "object") savedDraft = parsedDraft;
        }
      } catch {
        try { window.localStorage.removeItem(ADD_BOOK_DRAFT_KEY); } catch {}
      }

      const savedForm = savedDraft.form && typeof savedDraft.form === "object" ? savedDraft.form : {};
      const restoredForm = Object.fromEntries(
        Object.entries(emptyForm).map(([key, defaultValue]) => [
          key,
          typeof savedForm[key as keyof FormState] === "string"
            ? savedForm[key as keyof FormState]
            : defaultValue,
        ]),
      ) as FormState;
      const restoredCopies = Array.isArray(savedDraft.copyRows)
        ? savedDraft.copyRows
            .filter((row): row is Record<string, unknown> => !!row && typeof row === "object")
            .map((row) => ({
              accessionNumber: typeof row.accessionNumber === "string" ? row.accessionNumber : "",
              shelfNumber: typeof row.shelfNumber === "string" ? row.shelfNumber : "",
              acquisitionDate: typeof row.acquisitionDate === "string" ? row.acquisitionDate : "",
            }))
        : [];

      setForm(restoredForm);
      setCopyRows(restoredCopies.length ? restoredCopies : emptyCopyRows());
      setDraftReady(true);
    } else {
      setDraftReady(false);
    }
  }, [
    open,
    book,
    categories,
    publishers,
    authors,
  ]);

  useEffect(() => {
    if (!open || isEditing || !draftReady) return;
    try {
      window.localStorage.setItem(ADD_BOOK_DRAFT_KEY, JSON.stringify({ form, copyRows }));
    } catch {
      // Keep the form usable if browser storage is unavailable or full.
    }
  }, [open, isEditing, draftReady, form, copyRows]);

  /* ------------------------------------------------------------------------ */
  /* Search options                                                           */
  /* ------------------------------------------------------------------------ */

  const authorOptions: SearchOption[] = authors.map(
    (author) => ({
      id: String(author.id),
      label: author.name,
    }),
  );

  const categoryOptions: SearchOption[] = categories.map(
    (category) => ({
      id: String(category.id),
      label: category.name,
    }),
  );

  const publisherOptions: SearchOption[] = publishers.map(
    (publisher) => ({
      id: String(publisher.id),
      label: publisher.name,
    }),
  );

  /* ------------------------------------------------------------------------ */
  /* Update helper                                                            */
  /* ------------------------------------------------------------------------ */

  const updateField = <K extends keyof FormState>(
    field: K,
    value: FormState[K],
  ) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  /* ------------------------------------------------------------------------ */
  /* Save                                                                     */
  /* ------------------------------------------------------------------------ */

  const handleSave = async () => {
    if (!form.title.trim()) {
      toast.error("Title is required.");
      return;
    }

    if (!isEditing && (copyRows.some((row) => !/^[A-Za-z0-9._/-]{1,30}$/.test(row.accessionNumber.trim())) || new Set(copyRows.map((row) => row.accessionNumber.trim().toLowerCase())).size !== copyRows.length)) { toast.error("Enter a unique valid accession number for every physical copy."); return; }

    setSaving(true);

    try {
      const formData = new FormData();

      /* Basic information */

      if (!isEditing && form.isbn.trim()) {
        formData.append(
          "isbn",
          form.isbn.trim(),
        );
      }

      formData.append(
        "title",
        form.title.trim(),
      );

      /* Relationships */

      if (form.authorId) {
        formData.append(
          "author_id",
          form.authorId,
        );
      }
      if (!isEditing && form.authorName.trim()) {
        formData.append("author_name", form.authorName.trim());
      }

      if (form.publisherId) {
        formData.append(
          "publisher_id",
          form.publisherId,
        );
      }

      if (form.categoryId) {
        formData.append(
          "category_id",
          form.categoryId,
        );
      }

      /* Bibliographic information */

      if (form.edition.trim()) {
        formData.append(
          "edition",
          form.edition.trim(),
        );
      }

      if (form.volume.trim()) {
        formData.append(
          "volume",
          form.volume.trim(),
        );
      }

      if (form.series.trim()) {
        formData.append("series", form.series.trim());
      }

      if (form.language.trim()) {
        formData.append(
          "language",
          form.language.trim(),
        );
      }

      if (form.publicationPlace.trim()) {
        formData.append(
          "publication_place",
          form.publicationPlace.trim(),
        );
      }

      if (form.publicationYear.trim()) {
        formData.append(
          "publication_year",
          form.publicationYear.trim(),
        );
      }

      if (form.binding.trim()) {
        formData.append(
          "binding",
          form.binding.trim(),
        );
      }

      if (form.pages.trim()) {
        formData.append(
          "pages",
          form.pages.trim(),
        );
      }

      /* Financial / source information */

      if (form.price.trim()) {
        formData.append(
          "price",
          form.price.trim(),
        );
      }

      if (form.billDetails.trim()) {
        formData.append(
          "bill_details",
          form.billDetails.trim(),
        );
      }

      if (form.source.trim()) {
        formData.append(
          "source",
          form.source.trim(),
        );
      }

      /* Library information */

      if (form.callNumber.trim()) {
        formData.append(
          "call_number",
          form.callNumber.trim(),
        );
      }

      if (!isEditing) formData.append("copies", JSON.stringify(copyRows.map((row) => ({ accessionNumber: row.accessionNumber.trim(), shelfNumber: row.shelfNumber, acquisitionDate: row.acquisitionDate }))));

      if (form.remark.trim()) {
        formData.append(
          "remark",
          form.remark.trim(),
        );
      }

      if (form.description.trim()) {
        formData.append(
          "description",
          form.description.trim(),
        );
      }

      /* Book cover */

      if (coverFile) {
        formData.append(
          "cover_image",
          coverFile,
        );
      }

      /* API action */

      const result = isEditing
        ? await updateBookAction(
            book.id,
            formData,
          )
        : await createBookAction(formData);

      if (result.success) {
        if (!isEditing) {
          try { window.localStorage.removeItem(ADD_BOOK_DRAFT_KEY); } catch {}
          setDraftReady(false);
          setForm({ ...emptyForm });
          setCopyRows(emptyCopyRows());
        }
        toast.success(
          isEditing ? "Book updated successfully." : result.message || "Book created successfully.",
        );

        onOpenChange(false);
        router.refresh();
      } else {
        toast.error(
          result.message ||
            `Failed to ${
              isEditing
                ? "update"
                : "create"
            } book.`,
        );
      }
    } catch (error) {
      console.error(
        "Unexpected error while saving book:",
        error,
      );

      toast.error(
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again.",
      );
    } finally {
      setSaving(false);
    }
  };

  /* ------------------------------------------------------------------------ */
  /* Cover preview                                                            */
  /* ------------------------------------------------------------------------ */

  const coverPreview = coverFile
    ? URL.createObjectURL(coverFile)
    : existingCover;

  /* ------------------------------------------------------------------------ */
  /* UI                                                                       */
  /* ------------------------------------------------------------------------ */

  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
    >
      <SheetContent
        side="right"
        className="w-full sm:max-w-xl"
      >
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            <BookOpen className="size-5" />

            {isEditing
              ? "Edit Book"
              : "Add Book"}
          </SheetTitle>
        </SheetHeader>

        <ScrollArea className="min-h-0 flex-1 px-4">
          <div className="grid gap-5 pb-6">

            {/* ============================================================ */}
            {/* ISBN / CALL NUMBER / ACCESSION NUMBER                        */}
            {/* ============================================================ */}

            <div className="grid gap-4 sm:grid-cols-3">
              <TextInput
                id="isbn"
                label="ISBN"
                disabled={isEditing}
                value={form.isbn}
                onChange={(value) =>
                  updateField(
                    "isbn",
                    value,
                  )
                }
              />

              <TextInput
                id="callNumber"
                label="Call Number"
                value={form.callNumber}
                onChange={(value) =>
                  updateField(
                    "callNumber",
                    value,
                  )
                }
              />

            </div>

            {/* ============================================================ */}
            {/* TITLE / AUTHOR                                                */}
            {/* ============================================================ */}

            <div className="grid gap-4 sm:grid-cols-2">
              <TextInput
                id="title"
                label="Title"
                required
                value={form.title}
                onChange={(value) =>
                  updateField(
                    "title",
                    value,
                  )
                }
              />

              <SearchableInput
                label="Author / Editor"
                placeholder="Search author or editor..."
                value={form.authorName}
                options={authorOptions}
                onChange={(value) => {
                  updateField(
                    "authorName",
                    value,
                  );

                  updateField(
                    "authorId",
                    "",
                  );
                }}
                onSelect={(option) => {
                  updateField(
                    "authorName",
                    option.label,
                  );

                  updateField(
                    "authorId",
                    option.id,
                  );
                }}
              />
            </div>

            {/* ============================================================ */}
            {/* CATEGORY / PUBLISHER                                          */}
            {/* ============================================================ */}

            <div className="grid gap-4 sm:grid-cols-2">
              <SearchableInput
                label="Category"
                placeholder="Search category..."
                value={form.categoryName}
                options={categoryOptions}
                onChange={(value) => {
                  updateField(
                    "categoryName",
                    value,
                  );

                  updateField(
                    "categoryId",
                    "",
                  );
                }}
                onSelect={(option) => {
                  updateField(
                    "categoryName",
                    option.label,
                  );

                  updateField(
                    "categoryId",
                    option.id,
                  );
                }}
              />

              <SearchableInput
                label="Publisher"
                placeholder="Search publisher..."
                value={form.publisherName}
                options={publisherOptions}
                onChange={(value) => {
                  updateField(
                    "publisherName",
                    value,
                  );

                  updateField(
                    "publisherId",
                    "",
                  );
                }}
                onSelect={(option) => {
                  updateField(
                    "publisherName",
                    option.label,
                  );

                  updateField(
                    "publisherId",
                    option.id,
                  );
                }}
              />
            </div>

            {/* ============================================================ */}
            {/* EDITION / VOLUME / SERIES / LANGUAGE                          */}
            {/* ============================================================ */}

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <TextInput
                id="edition"
                label="Edition"
                type="number"
                integerOnly
                value={form.edition}
                onChange={(value) =>
                  updateField(
                    "edition",
                    value,
                  )
                }
              />

              <TextInput
                id="volume"
                label="Volume"
                value={form.volume}
                onChange={(value) =>
                  updateField(
                    "volume",
                    value,
                  )
                }
              />

              <TextInput
                id="series"
                label="Series (Optional)"
                value={form.series}
                onChange={(value) => updateField("series", value)}
              />

              <TextInput
                id="language"
                label="Language"
                value={form.language}
                onChange={(value) =>
                  updateField(
                    "language",
                    value,
                  )
                }
              />
            </div>

            {/* ============================================================ */}
            {/* PUBLICATION PLACE / YEAR                                     */}
            {/* ============================================================ */}

            <div className="grid gap-4 sm:grid-cols-2">
              <TextInput
                id="publicationPlace"
                label="Publication Place"
                value={form.publicationPlace}
                onChange={(value) =>
                  updateField(
                    "publicationPlace",
                    value,
                  )
                }
              />

              <TextInput
                id="publicationYear"
                label="Publication Year"
                value={form.publicationYear}
                onChange={(value) =>
                  updateField(
                    "publicationYear",
                    value,
                  )
                }
              />
            </div>

            {/* ============================================================ */}
            {/* BINDING / PAGES                                               */}
            {/* ============================================================ */}

            <div className="grid gap-4 sm:grid-cols-2">
              <TextInput
                id="binding"
                label="Binding"
                placeholder="e.g. HB, Paperback"
                value={form.binding}
                onChange={(value) =>
                  updateField(
                    "binding",
                    value,
                  )
                }
              />

              <TextInput
                id="pages"
                label="Pages"
                placeholder="e.g. 320, xvi + 407 p."
                value={form.pages}
                onChange={(value) =>
                  updateField(
                    "pages",
                    value,
                  )
                }
              />
            </div>

            {/* ============================================================ */}
            {/* PRICE / BILL DETAILS                                          */}
            {/* ============================================================ */}

            <div className="grid gap-4 sm:grid-cols-2">
              <TextInput
                id="price"
                label="Price"
                value={form.price}
                onChange={(value) =>
                  updateField(
                    "price",
                    value,
                  )
                }
              />

              <TextInput
                id="billDetails"
                label="Bill Details"
                value={form.billDetails}
                onChange={(value) =>
                  updateField(
                    "billDetails",
                    value,
                  )
                }
              />
            </div>

            {/* ============================================================ */}
            {/* SOURCE / TOTAL COPIES                                         */}
            {/* ============================================================ */}

            <div className="grid gap-4 sm:grid-cols-2">
              <TextInput
                id="source"
                label="Source"
                value={form.source}
                onChange={(value) =>
                  updateField(
                    "source",
                    value,
                  )
                }
              />

            </div>

            {!isEditing && <section className="space-y-3 rounded-lg border p-4"><div className="flex items-center justify-between"><h3 className="text-sm font-semibold">Physical copies and accession numbers</h3><Button type="button" variant="outline" size="sm" onClick={() => setCopyRows((rows) => [...rows, { accessionNumber: "", shelfNumber: "", acquisitionDate: "" }])}>Add copy</Button></div>{copyRows.map((row, index) => <div className="grid gap-2 sm:grid-cols-[1fr_1fr_1fr_auto]" key={index}><TextInput id={`accession-${index}`} label={`Accession No. ${index + 1}`} required value={row.accessionNumber} onChange={(value) => setCopyRows((rows) => rows.map((item, i) => i === index ? { ...item, accessionNumber: value.replace(/[^A-Za-z0-9._/-]/g, "").slice(0, 30) } : item))} /><TextInput id={`shelf-${index}`} label="Shelf" value={row.shelfNumber} onChange={(value) => setCopyRows((rows) => rows.map((item, i) => i === index ? { ...item, shelfNumber: value } : item))} /><TextInput id={`acquisition-${index}`} type="date" label="Acquisition date" value={row.acquisitionDate} onChange={(value) => setCopyRows((rows) => rows.map((item, i) => i === index ? { ...item, acquisitionDate: value } : item))} /><Button type="button" variant="ghost" disabled={copyRows.length === 1} onClick={() => setCopyRows((rows) => rows.filter((_, i) => i !== index))} aria-label="Remove copy">Remove</Button></div>)}</section>}

            {/* ============================================================ */}
            {/* REMARK                                                        */}
            {/* ============================================================ */}

            <TextInput
              id="remark"
              label="Remark"
              textArea
              value={form.remark}
              onChange={(value) =>
                updateField(
                  "remark",
                  value,
                )
              }
            />

            {/* ============================================================ */}
            {/* DESCRIPTION                                                    */}
            {/* ============================================================ */}

            <TextInput
              id="description"
              label="Description"
              textArea
              value={form.description}
              onChange={(value) =>
                updateField(
                  "description",
                  value,
                )
              }
            />

            {/* ============================================================ */}
            {/* BOOK COVER                                                     */}
            {/* ============================================================ */}

            <div>
              <label className="mb-1 block text-sm font-medium">
                Book Cover (optional)
              </label>

              <div className="flex items-center gap-3">
                {coverPreview && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={coverPreview}
                    alt="Cover preview"
                    className="size-16 rounded object-cover"
                  />
                )}

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    coverRef.current?.click()
                  }
                >
                  {coverFile
                    ? coverFile.name
                    : existingCover
                      ? "Replace Cover"
                      : "Upload Cover"}
                </Button>
              </div>

              <input
                ref={coverRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(event) => {
                  const file = event.target.files?.[0] ?? null;
                  if (file && file.size > 15 * 1024 * 1024) {
                    toast.error("Cover image must be 15 MB or smaller.");
                    event.target.value = "";
                    setCoverFile(null);
                    return;
                  }
                  setCoverFile(file);
                }}
              />
            </div>
          </div>
        </ScrollArea>

        {/* ================================================================ */}
        {/* FOOTER                                                           */}
        {/* ================================================================ */}

        <SheetFooter>
          <Button
            variant="outline"
            onClick={() =>
              onOpenChange(false)
            }
            disabled={saving}
          >
            Cancel
          </Button>

          <Button
            onClick={handleSave}
            disabled={saving}
          >
            {saving && (
              <Loader2 className="size-4 animate-spin" />
            )}

            {saving
              ? "Saving..."
              : isEditing
                ? "Save Changes"
                : "Create Book"}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
