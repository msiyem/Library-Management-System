import { redirect } from "next/navigation";
import { getCurrentUser } from "@/actions/get-current-user";
import { ROLE_HOME } from "@/lib/const";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { ErrorState } from "@/components/shared/error-state";
import { studentNavSections } from "./nav-sections";

export default async function StudentLayout({ children }: { children: React.ReactNode }) {
  const result = await getCurrentUser();

  if (!result.success || !result.data) {
    if (result.statusCode === 401) {
      redirect("/auth/login?redirect=/student");
    }
    return (
      <div className="flex min-h-screen items-center justify-center p-6">
        <ErrorState title="Couldn't load your account" description={result.message || "Please refresh the page or try again in a moment."} />
      </div>
    );
  }

  const user = result.data;

  if (user.role !== "student") {
    redirect(ROLE_HOME[user.role] || "/");
  }

  return (
    <DashboardShell sections={studentNavSections} user={user} homeUrl="/student" profileUrl="/student/profile">
      {children}
    </DashboardShell>
  );
}
