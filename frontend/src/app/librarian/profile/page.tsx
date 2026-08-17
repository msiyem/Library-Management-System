import type { Metadata } from "next";
import { PageHeader } from "@/components/shared/page-header";
import { ErrorState } from "@/components/shared/error-state";
import { ProfileView } from "@/components/profile/profile-view";
import { getCurrentUser } from "@/actions/get-current-user";

export const metadata: Metadata = { title: "My Profile" };

export default async function LibrarianProfilePage() {
  const result = await getCurrentUser();

  if (!result.success || !result.data) {
    return <ErrorState description={result.message} />;
  }

  return (
    <div className="space-y-6">
      <PageHeader title="My Profile" description="View your account details and change your password." />
      <ProfileView user={result.data} />
    </div>
  );
}
