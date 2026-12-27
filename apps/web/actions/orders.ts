"use server";

import { revalidatePath } from "next/cache";
import { returnServerError } from "next-safe-action";

import { ApiServiceError } from "@/lib/api";
import {
  returnOrderItemInputSchema,
  updateOrderStatusInputSchema,
  updatePaymentStatusInputSchema,
} from "@/lib/schemas/orders";
import { protectedActionClient } from "@/lib/safe-action";
import {
  returnOrderItem,
  updateOrderStatus,
  updatePaymentStatus,
} from "@/lib/services/orders";
import { toActionError } from "@/lib/to-action-error";

export const updateOrderStatusAction = protectedActionClient
  .inputSchema(updateOrderStatusInputSchema)
  .action(async ({ parsedInput }) => {
    try {
      await updateOrderStatus(parsedInput.orderId, parsedInput.status);
    } catch (error) {
      if (
        error instanceof ApiServiceError &&
        error.status === 422 &&
        error.errors?.status?.length
      ) {
        returnServerError("NOT_ENOUGH_STOCK");
      }

      returnServerError(toActionError(error));
    }

    revalidatePath("/");
  });

export const updatePaymentStatusAction = protectedActionClient
  .inputSchema(updatePaymentStatusInputSchema)
  .action(async ({ parsedInput }) => {
    try {
      await updatePaymentStatus(parsedInput.orderId, parsedInput.paymentStatus);
    } catch (error) {
      returnServerError(toActionError(error));
    }

    revalidatePath("/");
  });

export const returnOrderItemAction = protectedActionClient
  .inputSchema(returnOrderItemInputSchema)
  .action(async ({ parsedInput }) => {
    try {
      await returnOrderItem(parsedInput.orderId, parsedInput.itemId);
    } catch (error) {
      returnServerError(toActionError(error));
    }

    revalidatePath("/");
  });
