"use client";

import Link from "next/link";
import { BookMarked } from "lucide-react";

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarRail,
} from "@/components/ui/sidebar";
import { DashboardNav } from "./dashboard-nav";
import { NavUserMenu } from "./nav-user-menu";
import type { NavSection } from "./nav-types";
import type { UserResponse } from "@/types/user";
import { APP_NAME } from "@/lib/const";

interface AppSidebarProps {
  sections: NavSection[];
  user: UserResponse;
  profileUrl: string;
  homeUrl: string;
}

export function AppSidebar({ sections, user, profileUrl, homeUrl }: AppSidebarProps) {
  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="border-b border-sidebar-border">
        <Link href={homeUrl} className="flex items-center gap-2 px-2 py-2">
          <div className="flex size-8 -ml-2 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <BookMarked className="size-4" />
          </div>
          <span className="truncate font-semibold group-data-[collapsible=icon]:hidden">
            {APP_NAME}
          </span>
        </Link>
      </SidebarHeader>
      <SidebarContent>
        <DashboardNav sections={sections} />
      </SidebarContent>
      <SidebarFooter>
        <NavUserMenu user={user} profileUrl={profileUrl} />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
