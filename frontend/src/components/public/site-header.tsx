import Link from "next/link";
import { BookMarked } from "lucide-react";

import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { getCachedUser } from "@/lib/current-user";
import { getCookie } from "@/lib/cookies";
import { APP_NAME } from "@/lib/const";
import { SiteUserMenu } from "./site-user-menu";

export async function SiteHeader() {
  const token = await getCookie("token");
  const user = token ? await getCachedUser() : null;

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex shrink-0 items-center gap-2 font-semibold">
          <div className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <BookMarked className="size-4" />
          </div>
          <span>{APP_NAME}</span>
        </Link>

        <div className="ml-auto flex items-center gap-2">
          <ThemeToggle />
          {user ? (
            <SiteUserMenu user={user} />
          ) : (
            <Button size="sm" asChild>
              <Link href="/auth/login">Log in</Link>
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}
