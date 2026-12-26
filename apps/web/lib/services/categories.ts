import "server-only";

import { apiService } from "@/lib/api";
import { categoriesResponseSchema } from "@/lib/schemas/categories";

export async function listCategories() {
  const response = await apiService({ url: "categories" });

  return categoriesResponseSchema.parse(response).data;
}
