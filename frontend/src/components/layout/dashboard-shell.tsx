import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { AppSidebar } from "./app-sidebar";
import { DashboardTopbar } from "./dashboard-topbar";
import type { NavSection } from "./nav-types";
import type { UserResponse } from "@/types/user";

interface DashboardShellProps {
  sections: NavSection[];
  user: UserResponse;
  homeUrl: string;
  profileUrl: string;
  children: React.ReactNode;
}

export function DashboardShell({ sections, user, homeUrl, profileUrl, children }: DashboardShellProps) {
  return (
    <SidebarProvider>
      <AppSidebar sections={sections} user={user} homeUrl={homeUrl} profileUrl={profileUrl} />
      <SidebarInset>
        <DashboardTopbar />
        <main className="flex-1 bg-muted/30 p-4 sm:p-6">{children}</main>
      </SidebarInset>
    </SidebarProvider>
  );
}
