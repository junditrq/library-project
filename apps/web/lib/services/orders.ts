import "server-only";

import { apiService } from "@/lib/api";
import {
  orderResponseSchema,
  ordersResponseSchema,
  type OrderStatus,
  type PaymentStatus,
} from "@/lib/schemas/orders";

export async function listOrders() {
  const response = await apiService({ url: "orders" });

  return ordersResponseSchema.parse(response).data;
}

export async function updateOrderStatus(
  orderId: string,
  status: OrderStatus,
) {
  const response = await apiService({
    url: `orders/${orderId}/status`,
    options: {
      method: "PATCH",
      body: { status },
    },
  });

  return orderResponseSchema.parse(response).data;
}

export async function updatePaymentStatus(
  orderId: string,
  paymentStatus: PaymentStatus,
) {
  const response = await apiService({
    url: `orders/${orderId}/payment-status`,
    options: {
      method: "PATCH",
      body: { payment_status: paymentStatus },
    },
  });

  return orderResponseSchema.parse(response).data;
}

export async function returnOrderItem(orderId: string, itemId: string) {
  const response = await apiService({
    url: `orders/${orderId}/items/${itemId}/return`,
    options: { method: "PATCH" },
  });

  return orderResponseSchema.parse(response).data;
}
