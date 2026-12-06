export interface BookResponse {
  id: number;
  isbn?: string | null;
  title: string;
  edition?: string | null;
  volume?: string | null;
  series?: string | null;
  language?: string | null;
  publicationPlace?: string | null;
  publicationYear?: number | null;
  binding?: string | null;
  pages?: string | null;
  price?: number | string | null;
  billDetails?: string | null;
  source?: string | null;
  callNumber?: string | null;
  remark?: string | null;
  shelfNumber?: string | null;
  totalCopies: number;
  availableCopies: number;
  borrowedCopies?: number;
  legacyUntrackedCopies?: number;
  legacyUntrackedAvailableCopies?: number;
  isActive: boolean;
  description?: string | null;
  coverImage?: string | null;
  createdAt: string;
  updatedAt: string;
  authorId?: number | null;
  authorName?: string | null;
  publisherId?: number | null;
  publisherName?: string | null;
  categoryId?: number | null;
  categoryName?: string | null;
}

export interface BookFilters {
  q?: string;
  isbn?: string;
  author?: string;
  publisher?: string;
  category?: string;
  availability?: "available" | "borrowed";
  missingField?: string;
  includeArchived?: boolean;
  archivedOnly?: boolean;
  page?: number;
  limit?: number;
}
