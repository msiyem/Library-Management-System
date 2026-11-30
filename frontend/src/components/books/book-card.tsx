import Link from "next/link";
import { BookOpen } from "lucide-react";
import { ReactNode } from "react";

import { AvailabilityBadge } from "@/components/shared/availability-badge";
import { assetUrl } from "@/lib/const";
import { formatEdition } from "@/lib/book-edition";
import type { BookResponse } from "@/types/book";

interface BookCardProps {
  book: BookResponse;
  href?: string;
  footer?: ReactNode;
}

export function BookCard({ book, href, footer }: BookCardProps) {
  const cover = assetUrl(book.coverImage);
  const edition = formatEdition(book.edition);

  const coverContent = cover ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={cover}
      alt={book.title}
      className="absolute inset-0 h-full w-full object-contain p-3 transition-opacity duration-300 group-hover:opacity-95"
    />
  ) : (
    <div className="absolute inset-0 flex items-center justify-center">
      <BookOpen className="size-10 text-muted-foreground/40" />
    </div>
  );

  const coverPanel = (
    <div className="relative aspect-square w-full overflow-hidden bg-gradient-to-b from-muted/80 to-muted/30">
      {coverContent}
      {edition && (
        <span className="absolute left-3 top-3 z-10 rounded-full border border-sky-200/40 bg-sky-600 px-2 py-1 text-[10px] font-semibold leading-none text-white shadow-sm">
          {edition}
        </span>
      )}
      <div className="absolute right-2 top-2">
        <AvailabilityBadge availableCopies={book.availableCopies} />
      </div>
    </div>
  );

  return (
    <div className="group flex flex-col overflow-hidden rounded-xl border border-border bg-card transition hover:shadow-md">
      {href ? (
        <Link href={href} className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          {coverPanel}
        </Link>
      ) : (
        coverPanel
      )}

      <div className="flex flex-1 flex-col gap-1 p-3">
        {href ? (
          <Link href={href}>
            <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-foreground hover:text-primary">
              {book.title}
            </h3>
          </Link>
        ) : (
          <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-foreground">{book.title}</h3>
        )}
        <p className="line-clamp-1 text-xs text-muted-foreground">{book.authorName ?? "Unknown author"}</p>
        {book.categoryName && (
          <span className="mt-1 w-fit rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">
            {book.categoryName}
          </span>
        )}
        <p className="mt-1 text-xs text-muted-foreground">
          {book.availableCopies} of {book.totalCopies} available
        </p>
        {href && <Link className="mt-2 text-sm font-medium text-primary hover:underline" href={href}>View Details</Link>}

        {footer && <div className="mt-auto pt-3">{footer}</div>}
      </div>
    </div>
  );
}
