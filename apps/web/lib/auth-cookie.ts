import "server-only";

import { cookies } from "next/headers";

export const AUTH_COOKIE_NAME = "token";

export function authCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
  };
}

export async function setAuthToken(token: string) {
  (await cookies()).set(AUTH_COOKIE_NAME, token, authCookieOptions());
}

export async function clearAuthToken() {
  (await cookies()).delete(AUTH_COOKIE_NAME);
}
