import "server-only";

import type { ActionErrorCode } from "@/lib/action-errors";
import { ApiServiceError } from "@/lib/api";

export function toActionError(error: unknown): ActionErrorCode {
  if (error instanceof ApiServiceError) {
    if (error.status === 429) {
      return "TOO_MANY_ATTEMPTS";
    }
    if (error.status === 0) {
      return "SERVER_UNREACHABLE";
    }
  }

  console.error("Server action error:", error);
  return "UNEXPECTED";
}
