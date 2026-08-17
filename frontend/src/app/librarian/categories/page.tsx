import type { Metadata } from "next";
import { PageHeader } from "@/components/shared/page-header";
import { ErrorState } from "@/components/shared/error-state";
import { SimpleEntityManager } from "@/components/shared/simple-entity-manager";
import { getCategories } from "@/actions/category-actions";
import { createCategoryAction, updateCategoryAction, deleteCategoryAction } from "./actions";

export const metadata: Metadata = { title: "Categories" };

export default async function LibrarianCategoriesPage() {
  const result = await getCategories();

  return (
    <div className="space-y-6">
      <PageHeader title="Categories" description="Organize books into browsable categories." />

      {!result.success || !result.data ? (
        <ErrorState description={result.message} />
      ) : (
        <SimpleEntityManager
          entities={result.data}
          entityLabel="Category"
          secondaryField={{ key: "description", label: "Description", textArea: true }}
          createAction={createCategoryAction}
          updateAction={updateCategoryAction}
          deleteAction={deleteCategoryAction}
        />
      )}
    </div>
  );
}
