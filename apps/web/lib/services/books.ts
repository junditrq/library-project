import "server-only";

import { apiService } from "@/lib/api";
import {
  bookResponseSchema,
  booksResponseSchema,
  type BookListFilters,
  type CreateBookInput,
} from "@/lib/schemas/books";

export async function listBooks(filters: BookListFilters) {
  const response = await apiService({
    url: "books",
    options: {
      params: {
        search: filters.search || undefined,
        category_id: filters.categoryId || undefined,
      },
    },
  });

  return booksResponseSchema.parse(response).data;
}

export async function createBook(input: CreateBookInput) {
  const response = await apiService({
    url: "books",
    options: {
      method: "POST",
      body: input,
    },
  });

  return bookResponseSchema.parse(response).data;
}
