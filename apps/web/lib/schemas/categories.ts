import { z } from "zod";

export const categorySchema = z.object({
  id: z.union([z.string(), z.number()]),
  name: z.string().nullable(),
});

export const categoriesResponseSchema = z.object({
  data: z.array(categorySchema),
});

export const categoryResponseSchema = z.object({
  message: z.string(),
  data: categorySchema,
});

const CATEGORY_NAME_MAX_LENGTH = 150;

const categoryTranslationInputSchema = z.object({
  name: z.string().trim().min(1).max(CATEGORY_NAME_MAX_LENGTH),
});

export const createCategoryInputSchema = z.object({
  translations: z.object({
    ar: categoryTranslationInputSchema,
    en: categoryTranslationInputSchema,
  }),
});

export type ApiCategory = z.infer<typeof categorySchema>;

export type CategoryListFilters = {
  search?: string;
};

export type CreateCategoryInput = z.infer<typeof createCategoryInputSchema>;

export type CategoryFormInput = {
  translations: {
    ar: { name: string };
    en: { name: string };
  };
};

type CategoryFormValidationMessages = {
  nameRequired: string;
  nameTooLong: string;
};

export function createCategoryFormSchema(
  messages: CategoryFormValidationMessages,
) {
  const translationSchema = z.object({
    name: z
      .string()
      .trim()
      .min(1, { error: messages.nameRequired })
      .max(CATEGORY_NAME_MAX_LENGTH, { error: messages.nameTooLong }),
  });

  return z.object({
    translations: z.object({
      ar: translationSchema,
      en: translationSchema,
    }),
  });
}

export function createCategoryFormDefaults(): CategoryFormInput {
  return {
    translations: {
      ar: { name: "" },
      en: { name: "" },
    },
  };
}

export function toCreateCategoryInput(
  values: CategoryFormInput,
): CreateCategoryInput {
  return {
    translations: {
      ar: { name: values.translations.ar.name.trim() },
      en: { name: values.translations.en.name.trim() },
    },
  };
}
