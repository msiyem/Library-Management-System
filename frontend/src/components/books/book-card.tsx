import Link from "next/link";
import { BookOpen } from "lucide-react";
import { ReactNode } from "react";

import { AvailabilityBadge } from "@/components/shared/availability-badge";
import { assetUrl } from "@/lib/const";
import type { BookResponse } from "@/types/book";

interface BookCardProps {
  book: BookResponse;
  href?: string;
  footer?: ReactNode;
}

export function BookCard({ book, href, footer }: BookCardProps) {
  const cover = assetUrl(book.coverImage);

  const coverContent = cover ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={cover}
      alt={book.title}
      className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
    />
  ) : (
    <div className="flex h-full w-full items-center justify-center">
      <BookOpen className="size-10 text-muted-foreground/40" />
    </div>
  );

  return (
    <div className="group flex flex-col overflow-hidden rounded-xl border border-border bg-card transition hover:shadow-md">
      {href ? (
        <Link href={href} className="relative block aspect-[3/4] w-full overflow-hidden bg-muted">
          {coverContent}
          <div className="absolute right-2 top-2">
            <AvailabilityBadge availableCopies={book.availableCopies} />
          </div>
        </Link>
      ) : (
        <div className="relative block aspect-[3/4] w-full overflow-hidden bg-muted">
          {coverContent}
          <div className="absolute right-2 top-2">
            <AvailabilityBadge availableCopies={book.availableCopies} />
          </div>
        </div>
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
        {book.edition && <p className="text-xs font-medium text-foreground">Edition: {book.edition}</p>}
        {book.categoryName && (
          <span className="mt-1 w-fit rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">
            {book.categoryName}
          </span>
        )}
        <p className="mt-1 text-xs text-muted-foreground">
          {book.availableCopies} of {book.totalCopies} available
        </p>

        {footer && <div className="mt-auto pt-3">{footer}</div>}
      </div>
    </div>
  );
}
