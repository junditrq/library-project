"use server";

import { redirect } from "next/navigation";
import { returnServerError } from "next-safe-action";

import { ApiServiceError } from "@/lib/api";
import { clearAuthToken, setAuthToken } from "@/lib/auth-cookie";
import { loginInputSchema } from "@/lib/schemas/auth";
import { publicActionClient } from "@/lib/safe-action";
import { login, logout } from "@/lib/services/auth";
import { toActionError } from "@/lib/to-action-error";

export const loginAction = publicActionClient
  .inputSchema(loginInputSchema)
  .action(async ({ parsedInput }) => {
    let session: Awaited<ReturnType<typeof login>>;
    try {
      session = await login(parsedInput);
    } catch (error) {
      if (error instanceof ApiServiceError && error.status === 401) {
        returnServerError("INVALID_CREDENTIALS");
      }
      returnServerError(toActionError(error));
    }

    if (session.user.role !== "owner") {
      returnServerError("NOT_OWNER");
    }

    await setAuthToken(session.token);
    redirect("/");
  });

export const logoutAction = publicActionClient.action(async () => {
  try {
    await logout();
  } catch (error) {
    console.error("Logout request failed:", error);
  } finally {
    await clearAuthToken();
  }

  redirect("/login");
});
