import { z } from "zod";

import { categorySchema } from "@/lib/schemas/categories";

const apiIdSchema = z.union([z.string(), z.number()]);

export const bookSchema = z.object({
  id: apiIdSchema,
  category_id: apiIdSchema,
  available_quantity: z.number().int().nonnegative(),
  price: z.union([z.string(), z.number()]).transform(String),
  title: z.string().nullable(),
  author_name: z.string().nullable(),
  description: z.string().nullable(),
  category: categorySchema,
});

export const booksResponseSchema = z.object({
  data: z.array(bookSchema),
});

export const bookResponseSchema = z.object({
  message: z.string(),
  data: bookSchema,
});

const bookTranslationInputSchema = z.object({
  title: z.string().trim().min(1).max(255),
  author_name: z.string().trim().min(1).max(255),
  description: z.string().trim().nullable(),
});

export const createBookInputSchema = z.object({
  category_id: z.number().int().positive(),
  available_quantity: z.number().int().min(0),
  price: z
    .number()
    .finite()
    .min(0)
    .refine((value) => /^\d+(\.\d{1,2})?$/.test(String(value)), {
      message: "Price must have at most 2 decimal places",
    }),
  translations: z.object({
    ar: bookTranslationInputSchema,
    en: bookTranslationInputSchema,
  }),
});

export type BookListFilters = {
  search?: string;
  categoryId?: string;
};

export type CreateBookInput = z.infer<typeof createBookInputSchema>;

export type BookFormInput = {
  category_id: string;
  available_quantity: string;
  price: string;
  translations: {
    ar: BookTranslationFormInput;
    en: BookTranslationFormInput;
  };
};

type BookTranslationFormInput = {
  title: string;
  author_name: string;
  description: string;
};

export type BookFormValidationMessages = {
  categoryRequired: string;
  quantityInvalid: string;
  priceInvalid: string;
  titleRequired: string;
  titleTooLong: string;
  authorRequired: string;
  authorTooLong: string;
};

export function createBookFormSchema(messages: BookFormValidationMessages) {
  const translationSchema = z.object({
    title: z
      .string()
      .trim()
      .min(1, { error: messages.titleRequired })
      .max(255, { error: messages.titleTooLong }),
    author_name: z
      .string()
      .trim()
      .min(1, { error: messages.authorRequired })
      .max(255, { error: messages.authorTooLong }),
    description: z.string().trim(),
  });

  return z.object({
    category_id: z
      .string()
      .trim()
      .min(1, { error: messages.categoryRequired }),
    available_quantity: z
      .string()
      .trim()
      .refine(
        (value) => /^\d+$/.test(value) && Number.isSafeInteger(Number(value)),
        { error: messages.quantityInvalid },
      ),
    price: z
      .string()
      .trim()
      .refine((value) => /^\d+(\.\d{1,2})?$/.test(value), {
        error: messages.priceInvalid,
      }),
    translations: z.object({
      ar: translationSchema,
      en: translationSchema,
    }),
  });
}

export function createBookFormDefaults(): BookFormInput {
  const translation = { title: "", author_name: "", description: "" };

  return {
    category_id: "",
    available_quantity: "",
    price: "",
    translations: {
      ar: { ...translation },
      en: { ...translation },
    },
  };
}

export function toCreateBookInput(values: BookFormInput): CreateBookInput {
  return {
    category_id: Number(values.category_id),
    available_quantity: Number(values.available_quantity),
    price: Number(values.price),
    translations: {
      ar: {
        title: values.translations.ar.title,
        author_name: values.translations.ar.author_name,
        description: values.translations.ar.description || null,
      },
      en: {
        title: values.translations.en.title,
        author_name: values.translations.en.author_name,
        description: values.translations.en.description || null,
      },
    },
  };
}
