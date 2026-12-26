import { getTranslations } from "next-intl/server";

import { AddBookDialog } from "@/components/add-book-dialog";
import { BooksFilters } from "@/components/books-filters";
import { BooksTable } from "@/components/books-table";
import { getBooks, getCategories } from "@/lib/dal";

function firstParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function BooksPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const params = await searchParams;
  const search = firstParam(params.search) ?? "";
  const categoryId = firstParam(params.category_id) ?? "";

  const [books, categories, t] = await Promise.all([
    getBooks({ search, categoryId }),
    getCategories(),
    getTranslations("Books"),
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
        <AddBookDialog categories={categories} />
      </div>

      <BooksFilters categories={categories} />
      <BooksTable books={books} />
    </div>
  );
}
