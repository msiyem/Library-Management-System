import type { Metadata } from "next";
import { PageHeader } from "@/components/shared/page-header";
import { ErrorState } from "@/components/shared/error-state";
import { NameOnlyEntityManager } from "@/components/shared/name-only-entity-manager";
import { getAuthors } from "@/actions/author-actions";
import { createAuthorAction, updateAuthorAction, deleteAuthorAction } from "./actions";

export const metadata: Metadata = { title: "Authors" };

export default async function LibrarianAuthorsPage() {
  const result = await getAuthors();

  return (
    <div className="space-y-6">
      <PageHeader title="Authors" description="Manage author names used across the catalog." />

      {!result.success || !result.data ? (
        <ErrorState description={result.message} />
      ) : (
        <NameOnlyEntityManager
          entities={result.data}
          entityLabel="Author"
          createAction={createAuthorAction}
          updateAction={updateAuthorAction}
          deleteAction={deleteAuthorAction}
        />
      )}
    </div>
  );
}
