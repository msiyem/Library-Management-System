"use client";

import { useTransition } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { ChevronDown, Home, Loader2, LogOut, User as UserIcon } from "lucide-react";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { initials } from "@/lib/utils";
import { logoutAction } from "@/actions/logout-action";
import type { UserResponse } from "@/types/user";

export function SiteUserMenu({ user }: { user: UserResponse }) {
  const [isLoggingOut, startTransition] = useTransition();
  const homeUrl = user.role === "librarian" ? "/librarian" : "/student";
  const profileUrl = `${homeUrl}/profile`;

  const handleLogout = () => {
    startTransition(async () => {
      try {
        await logoutAction();
      } catch (error) {
        if (error instanceof Error && error.message === "NEXT_REDIRECT") throw error;
        console.error("Unexpected error while logging out:", error);
        toast.error("Failed to log out. Please try again.");
      }
    });
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="flex items-center gap-2 rounded-md px-2 py-1.5 text-sm font-medium text-white outline-none transition hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-sky-300">
        <Avatar className="size-6">
          <AvatarFallback className="bg-sky-400 text-[10px] text-slate-950">{initials(user.name)}</AvatarFallback>
        </Avatar>
        <span className="hidden sm:inline">{user.name}</span>
        <ChevronDown className="size-4" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52">
        <DropdownMenuLabel className="font-normal">
          <p className="truncate text-sm font-medium text-foreground">{user.name}</p>
          <p className="truncate text-xs capitalize text-muted-foreground">{user.role}</p>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href={homeUrl} className="flex items-center gap-2">
            <Home className="size-4 text-muted-foreground" />
            Dashboard
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href={profileUrl} className="flex items-center gap-2">
            <UserIcon className="size-4 text-muted-foreground" />
            Profile
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={handleLogout} disabled={isLoggingOut} className="gap-2 text-destructive focus:text-destructive">
          {isLoggingOut ? <Loader2 className="size-4 animate-spin" /> : <LogOut className="size-4" />}
          {isLoggingOut ? "Logging out..." : "Logout"}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
