import "server-only";

import { apiService } from "@/lib/api";
import {
  apiUserSchema,
  loginResponseSchema,
  type LoginInput,
} from "@/lib/schemas/auth";

export async function login(input: LoginInput) {
  const response = await apiService({
    url: "login",
    options: {
      method: "POST",
      body: input,
      requiresAuth: false,
    },
  });

  return loginResponseSchema.parse(response);
}

export async function getMe() {
  const response = await apiService({ url: "me" });

  return apiUserSchema.parse(response);
}

export async function logout() {
  await apiService({
    url: "logout",
    options: { method: "POST" },
  });
}
