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
    <header className="sticky top-0 z-40 border-b border-white/10 bg-slate-950/95 text-white shadow-sm backdrop-blur-sm supports-[backdrop-filter]:bg-slate-950/83">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex shrink-0 items-center gap-2 font-semibold tracking-tight text-white">
          <div className="flex size-8 items-center justify-center rounded-lg bg-sky-400 text-slate-950 shadow-sm shadow-sky-400/20">
            <BookMarked className="size-4" />
          </div>
          <span>{APP_NAME}</span>
        </Link>

        <div className="ml-auto flex items-center gap-2">
          <ThemeToggle className="size-9 text-white hover:bg-white/10 hover:text-white" />
          {user ? (
            <SiteUserMenu user={user} />
          ) : (
            <Button size="sm" asChild>
              <Link href="/auth/login" className="bg-sky-400 text-slate-950 shadow-sm hover:bg-sky-300">
                Log in
              </Link>
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}
