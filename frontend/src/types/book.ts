export interface BookResponse {
  id: number;
  isbn: string;
  title: string;
  edition?: string | null;
  language?: string | null;
  shelfNumber?: string | null;
  totalCopies: number;
  availableCopies: number;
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
  page?: number;
  limit?: number;
}
