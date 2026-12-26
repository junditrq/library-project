import "server-only";

import { createMiddleware, createSafeActionClient } from "next-safe-action";

import type { ActionErrorCode } from "@/lib/action-errors";
import { verifySession } from "@/lib/dal";

export const publicActionClient = createSafeActionClient({
  defaultValidationErrorsShape: "flattened",
  handleServerError(error): ActionErrorCode {
    console.error("Server action error:", error);
    return "UNEXPECTED";
  },
});

const requireOwner = createMiddleware<{
  serverError: ActionErrorCode;
}>().define(async ({ next }) => {
  const user = await verifySession();
  return next({ ctx: { user } });
});

export const protectedActionClient = publicActionClient.use(requireOwner);
