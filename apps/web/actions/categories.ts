"use server";

import { revalidatePath } from "next/cache";
import { returnServerError } from "next-safe-action";

import { createCategoryInputSchema } from "@/lib/schemas/categories";
import { protectedActionClient } from "@/lib/safe-action";
import { createCategory } from "@/lib/services/categories";
import { toActionError } from "@/lib/to-action-error";

export const createCategoryAction = protectedActionClient
  .inputSchema(createCategoryInputSchema)
  .action(async ({ parsedInput }) => {
    try {
      await createCategory(parsedInput);
    } catch (error) {
      returnServerError(toActionError(error));
    }

    revalidatePath("/categories");
    revalidatePath("/books");
  });
