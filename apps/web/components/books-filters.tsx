"use client";

import { useTransition } from "react";
import { useTranslations } from "next-intl";
import {
  debounce,
  defaultRateLimit,
  parseAsString,
  useQueryStates,
} from "nuqs";

import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Category } from "@/lib/dal";

const ALL_CATEGORIES = "all";

const booksFilterParsers = {
  search: parseAsString.withDefault(""),
  categoryId: parseAsString.withDefault(""),
};

const booksFilterUrlKeys = {
  categoryId: "category_id",
};

type BooksFiltersProps = {
  categories: Category[];
};

export function BooksFilters({ categories }: BooksFiltersProps) {
  const t = useTranslations("Books");
  const [isPending, startTransition] = useTransition();
  const [filters, setFilters] = useQueryStates(booksFilterParsers, {
    urlKeys: booksFilterUrlKeys,
    shallow: false,
    startTransition,
  });
  const { search, categoryId } = filters;

  function handleSearchChange(value: string) {
    void setFilters(
      { search: value },
      {
        limitUrlUpdates: value === "" ? defaultRateLimit : debounce(300),
      },
    );
  }

  function handleCategoryChange(value: string) {
    const nextCategoryId = value === ALL_CATEGORIES ? "" : value;

    void setFilters({
      search,
      categoryId: nextCategoryId,
    });
  }

  const categoryItems: Record<string, string> = {
    [ALL_CATEGORIES]: t("filters.allCategories"),
    ...Object.fromEntries(
      categories.map((category) => [
        category.id,
        category.name ?? t("uncategorized"),
      ]),
    ),
  };

  return (
    <div role="search" aria-label={t("filters.label")} aria-busy={isPending}>
      <FieldGroup className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <Field className="sm:max-w-sm">
          <FieldLabel htmlFor="books-search">{t("filters.search")}</FieldLabel>
          <Input
            id="books-search"
            type="search"
            value={search}
            placeholder={t("filters.searchPlaceholder")}
            autoComplete="off"
            onChange={(event) => handleSearchChange(event.target.value)}
          />
        </Field>

        <Field className="sm:max-w-xs">
          <FieldLabel htmlFor="books-category-filter">
            {t("filters.category")}
          </FieldLabel>
          <Select
            items={categoryItems}
            value={categoryId || ALL_CATEGORIES}
            onValueChange={(value) => {
              if (typeof value === "string") {
                handleCategoryChange(value);
              }
            }}
          >
            <SelectTrigger id="books-category-filter" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value={ALL_CATEGORIES}>
                  {t("filters.allCategories")}
                </SelectItem>
                {categories.map((category) => (
                  <SelectItem key={category.id} value={category.id}>
                    {category.name ?? t("uncategorized")}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </Field>
      </FieldGroup>

      {isPending ? (
        <span role="status" className="sr-only">
          {t("filters.updating")}
        </span>
      ) : null}
    </div>
  );
}
