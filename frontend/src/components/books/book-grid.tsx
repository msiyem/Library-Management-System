import { ReactNode } from "react";
import { BookOpen } from "lucide-react";

import { BookCard } from "./book-card";
import type { BookResponse } from "@/types/book";

interface BookGridProps {
  books: BookResponse[];
  hrefFor?: (book: BookResponse) => string;
  footerFor?: (book: BookResponse) => ReactNode;
}

export function BookGrid({ books, hrefFor, footerFor }: BookGridProps) {
  if (books.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed p-16 text-center">
        <BookOpen className="size-8 text-muted-foreground" />
        <p className="font-medium text-foreground">No books found</p>
        <p className="text-sm text-muted-foreground">Try adjusting your search or filters.</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
      {books.map((book) => (
        <BookCard key={book.id} book={book} href={hrefFor?.(book)} footer={footerFor?.(book)} />
      ))}
    </div>
  );
}
