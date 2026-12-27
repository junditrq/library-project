import { z } from "zod";

export const userRoleSchema = z.enum(["owner", "user"]);

export const apiUserSchema = z.object({
  id: z.union([z.string(), z.number()]),
  name: z.string().min(1),
  role: userRoleSchema,
});

export const loginResponseSchema = z.object({
  token: z.string().min(1),
  user: apiUserSchema,
});

export function createLoginFormSchema(messages?: {
  phone: string;
  password: string;
}) {
  return z.object({
    phone: z
      .string()
      .regex(/^\d{10}$/, messages ? { error: messages.phone } : undefined),
    password: z
      .string()
      .min(8, messages ? { error: messages.password } : undefined),
  });
}

export const loginInputSchema = createLoginFormSchema();

export type LoginInput = z.infer<typeof loginInputSchema>;
export type LoginFormInput = z.infer<ReturnType<typeof createLoginFormSchema>>;
