"use server";

import { revalidatePath } from "next/cache";
import { returnServerError } from "next-safe-action";

import { createBookInputSchema } from "@/lib/schemas/books";
import { protectedActionClient } from "@/lib/safe-action";
import { createBook } from "@/lib/services/books";
import { toActionError } from "@/lib/to-action-error";

export const createBookAction = protectedActionClient
  .inputSchema(createBookInputSchema)
  .action(async ({ parsedInput }) => {
    try {
      await createBook(parsedInput);
    } catch (error) {
      returnServerError(toActionError(error));
    }

    revalidatePath("/books");
  });
