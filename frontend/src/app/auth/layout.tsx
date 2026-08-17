import { redirect } from "next/navigation";
import { getCookie } from "@/lib/cookies";
import { ROLE_HOME } from "@/lib/const";

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  const token = await getCookie("token");
  const role = await getCookie("role");

  if (token) {
    redirect(role && ROLE_HOME[role] ? ROLE_HOME[role] : "/");
  }

  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-muted/40 px-4 py-10">
      {children}
    </div>
  );
}
