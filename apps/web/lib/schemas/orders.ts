import { z } from "zod";

export const orderStatusSchema = z.enum(["pending", "sent", "received"]);
export const paymentStatusSchema = z.enum(["unpaid", "paid"]);
export const paymentMethodSchema = z.enum(["cash", "card"]);

const apiIdSchema = z.union([z.string(), z.number()]);

const apiBorrowerSchema = z.object({
  id: apiIdSchema,
  name: z.string().min(1),
});

const apiBookSchema = z.object({
  title: z.string().nullable(),
});

const orderItemSchema = z.object({
  id: apiIdSchema,
  quantity: z.number().int().positive(),
  return_date: z.string().min(1),
  returned_at: z.string().nullable(),
  book: apiBookSchema,
});

export const orderSchema = z.object({
  id: apiIdSchema,
  status: orderStatusSchema,
  payment_status: paymentStatusSchema,
  payment_method: paymentMethodSchema,
  delivery_address: z.string().min(1),
  created_at: z.string().min(1),
  borrower: apiBorrowerSchema,
  items: z.array(orderItemSchema),
});

export const ordersResponseSchema = z.object({
  data: z.array(orderSchema),
});

export const orderResponseSchema = z.object({
  message: z.string(),
  data: orderSchema,
});

const entityIdSchema = z.string().regex(/^[1-9]\d*$/);

export const updateOrderStatusInputSchema = z.object({
  orderId: entityIdSchema,
  status: orderStatusSchema,
});

export const updatePaymentStatusInputSchema = z.object({
  orderId: entityIdSchema,
  paymentStatus: paymentStatusSchema,
});

export const returnOrderItemInputSchema = z.object({
  orderId: entityIdSchema,
  itemId: entityIdSchema,
});

export type OrderStatus = z.infer<typeof orderStatusSchema>;
export type PaymentStatus = z.infer<typeof paymentStatusSchema>;
export type PaymentMethod = z.infer<typeof paymentMethodSchema>;
