import "server-only";

import { apiService } from "@/lib/api";
import {
  categoriesResponseSchema,
  categoryResponseSchema,
  type CategoryListFilters,
  type CreateCategoryInput,
} from "@/lib/schemas/categories";

export async function listCategories(filters: CategoryListFilters = {}) {
  const response = await apiService({
    url: "categories",
    options: {
      params: {
        search: filters.search || undefined,
      },
    },
  });

  return categoriesResponseSchema.parse(response).data;
}

export async function createCategory(input: CreateCategoryInput) {
  const response = await apiService({
    url: "categories",
    options: {
      method: "POST",
      body: input,
    },
  });

  return categoryResponseSchema.parse(response).data;
}
