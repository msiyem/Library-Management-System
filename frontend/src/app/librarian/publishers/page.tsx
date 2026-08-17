import type { Metadata } from "next";
import { PageHeader } from "@/components/shared/page-header";
import { ErrorState } from "@/components/shared/error-state";
import { NameOnlyEntityManager } from "@/components/shared/name-only-entity-manager";
import { getPublishers } from "@/actions/publisher-actions";
import { createPublisherAction, updatePublisherAction, deletePublisherAction } from "./actions";

export const metadata: Metadata = { title: "Publishers" };

export default async function LibrarianPublishersPage() {
  const result = await getPublishers();

  return (
    <div className="space-y-6">
      <PageHeader title="Publishers" description="Manage the list of publishers in the catalog." />

      {!result.success || !result.data ? (
        <ErrorState description={result.message} />
      ) : (
        <NameOnlyEntityManager
          entities={result.data}
          entityLabel="Publisher"
          createAction={createPublisherAction}
          updateAction={updatePublisherAction}
          deleteAction={deletePublisherAction}
        />
      )}
    </div>
  );
}
