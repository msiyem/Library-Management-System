import { redirect } from "next/navigation";
import { getCookie } from "@/lib/cookies";
import { getCurrentUser } from "@/actions/get-current-user";
import { endSession } from "@/actions/auth-session";
import { ROLE_HOME } from "@/lib/const";
import { SiteHeader } from "@/components/public/site-header";
import { SiteFooter } from "@/components/public/site-footer";
import { HeroSection } from "@/components/public/hero-section";
import { FeaturesSection } from "@/components/public/features-section";

export default async function LandingPage() {
  const token = await getCookie("token");

  if (token) {
    const result = await getCurrentUser();

    if (result.success && result.data) {
      redirect(ROLE_HOME[result.data.role] || "/");
    }

    // Remove expired or revoked sessions so the landing page shows the logged-out nav.
    await endSession();
  }

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1">
        <HeroSection />
        <FeaturesSection />
      </main>
      <SiteFooter />
    </div>
  );
}
