import { getTranslations } from "next-intl/server";

import { AddCategoryDialog } from "@/components/add-category-dialog";
import { CategoriesFilters } from "@/components/categories-filters";
import { CategoriesTable } from "@/components/categories-table";
import { getCategories } from "@/lib/dal";

function firstParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function CategoriesPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const params = await searchParams;
  const search = firstParam(params.search) ?? "";

  const [categories, t] = await Promise.all([
    getCategories({ search }),
    getTranslations("Categories"),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold tracking-tight">
            {t("title")}
          </h1>
          <p className="text-sm text-muted-foreground">{t("description")}</p>
        </div>
        <AddCategoryDialog />
      </div>

      <CategoriesFilters />
      <CategoriesTable categories={categories} />
    </div>
  );
}
