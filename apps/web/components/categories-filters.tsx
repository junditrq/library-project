"use client";

import { useTransition } from "react";
import { useTranslations } from "next-intl";
import { debounce, defaultRateLimit, parseAsString, useQueryState } from "nuqs";

import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

export function CategoriesFilters() {
  const t = useTranslations("Categories");
  const [isPending, startTransition] = useTransition();
  const [search, setSearch] = useQueryState(
    "search",
    parseAsString.withDefault("").withOptions({
      shallow: false,
      startTransition,
    }),
  );

  function handleSearchChange(value: string) {
    void setSearch(value, {
      limitUrlUpdates: value === "" ? defaultRateLimit : debounce(300),
    });
  }

  return (
    <div role="search" aria-label={t("filters.label")} aria-busy={isPending}>
      <FieldGroup className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <Field className="sm:max-w-sm">
          <FieldLabel htmlFor="categories-search">
            {t("filters.search")}
          </FieldLabel>
          <Input
            id="categories-search"
            type="search"
            value={search}
            placeholder={t("filters.searchPlaceholder")}
            autoComplete="off"
            onChange={(event) => handleSearchChange(event.target.value)}
          />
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
