import { z } from "zod";

export const categorySchema = z.object({
  id: z.union([z.string(), z.number()]),
  name: z.string().nullable(),
});

export const categoriesResponseSchema = z.object({
  data: z.array(categorySchema),
});

export type ApiCategory = z.infer<typeof categorySchema>;
