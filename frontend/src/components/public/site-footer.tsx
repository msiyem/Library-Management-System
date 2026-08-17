import { BookMarked } from "lucide-react";
import { APP_NAME } from "@/lib/const";

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-muted/30">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-center gap-2 px-4 py-8 text-sm text-muted-foreground sm:px-6 lg:px-8">
        <div className="flex items-center gap-2">
          <BookMarked className="size-4" />
          <span>&copy; {new Date().getFullYear()} {APP_NAME}</span>
        </div>
      </div>
    </footer>
  );
}
