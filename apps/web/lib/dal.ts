import "server-only";

import { cache } from "react";
import { cookies } from "next/headers";
import { forbidden, redirect, unauthorized } from "next/navigation";

import { ApiServiceError } from "@/lib/api";
import { AUTH_COOKIE_NAME } from "@/lib/auth-cookie";
import { getMe } from "@/lib/services/auth";

export type SessionUser = {
  id: string;
  name: string;
};

export const verifySession = cache(async (): Promise<SessionUser> => {
  const token = (await cookies()).get(AUTH_COOKIE_NAME)?.value;
  if (!token) {
    redirect("/login");
  }

  let user: Awaited<ReturnType<typeof getMe>>;
  try {
    user = await getMe();
  } catch (error) {
    if (error instanceof ApiServiceError) {
      if (error.status === 401) {
        unauthorized();
      }
      if (error.status === 403) {
        forbidden();
      }
    }
    throw error;
  }

  if (user.role !== "owner") {
    forbidden();
  }

  return {
    id: String(user.id),
    name: user.name,
  };
});
