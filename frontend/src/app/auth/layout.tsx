import { redirect } from "next/navigation";
import { getCookie } from "@/lib/cookies";
import { ROLE_HOME } from "@/lib/const";
import { getCurrentUser } from "@/actions/get-current-user";
import { endSession } from "@/actions/auth-session";

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  const token = await getCookie("token");

  if (token) {
    const result = await getCurrentUser();

    if (result.success && result.data) {
      redirect(ROLE_HOME[result.data.role] || "/");
    }

    // An expired or revoked token should not trap the user in a redirect loop
    // or prevent the login page from rendering.
    await endSession();
  }

  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-muted/40 px-4 py-10">
      {children}
    </div>
  );
}
