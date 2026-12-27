import "server-only";

import { cache } from "react";
import { cookies } from "next/headers";
import { forbidden, redirect, unauthorized } from "next/navigation";

import { ApiServiceError } from "@/lib/api";
import { AUTH_COOKIE_NAME } from "@/lib/auth-cookie";
import type {
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
} from "@/lib/schemas/orders";
import type { BookListFilters } from "@/lib/schemas/books";
import type { CategoryListFilters } from "@/lib/schemas/categories";
import { getMe } from "@/lib/services/auth";
import { listBooks } from "@/lib/services/books";
import { listCategories } from "@/lib/services/categories";
import { listOrders } from "@/lib/services/orders";

export type SessionUser = {
  id: string;
  name: string;
};

export type OrderItem = {
  id: string;
  bookTitle: string | null;
  quantity: number;
  returnDate: string;
  returnedAt: string | null;
};

export type Order = {
  id: string;
  borrowerName: string;
  createdAt: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentMethod: PaymentMethod;
  deliveryAddress: string;
  isOverdue: boolean;
  returnedBooks: number;
  totalBooks: number;
  items: OrderItem[];
};

export type Category = {
  id: string;
  name: string | null;
};

export type Book = {
  id: string;
  categoryId: string;
  title: string | null;
  authorName: string | null;
  description: string | null;
  categoryName: string | null;
  availableQuantity: number;
  price: string;
};

function formatLocalDate(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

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

export const getOrders = async (): Promise<Order[]> => {
  await verifySession();
  const orders = await listOrders();
  const today = formatLocalDate(new Date());

  return orders.map((order) => {
    const returnedBooks = order.items.reduce(
      (total, item) => total + (item.returned_at !== null ? item.quantity : 0),
      0,
    );
    const totalBooks = order.items.reduce(
      (total, item) => total + item.quantity,
      0,
    );

    return {
      id: String(order.id),
      borrowerName: order.borrower.name,
      createdAt: order.created_at,
      status: order.status,
      paymentStatus: order.payment_status,
      paymentMethod: order.payment_method,
      deliveryAddress: order.delivery_address,
      isOverdue:
        order.status !== "pending" &&
        order.items.some(
          (item) => item.returned_at === null && item.return_date < today,
        ),
      returnedBooks,
      totalBooks,
      items: order.items.map((item) => ({
        id: String(item.id),
        bookTitle: item.book.title,
        quantity: item.quantity,
        returnDate: item.return_date,
        returnedAt: item.returned_at,
      })),
    };
  });
};

export const getBooks = async (filters: BookListFilters): Promise<Book[]> => {
  await verifySession();
  const books = await listBooks({
    search: filters.search?.trim() || undefined,
    categoryId: filters.categoryId?.trim() || undefined,
  });

  return books.map((book) => ({
    id: String(book.id),
    categoryId: String(book.category_id),
    title: book.title,
    authorName: book.author_name,
    description: book.description,
    categoryName: book.category?.name ?? null,
    availableQuantity: book.available_quantity,
    price: book.price,
  }));
};

export const getCategories = async (
  filters: CategoryListFilters = {},
): Promise<Category[]> => {
  await verifySession();
  const categories = await listCategories({
    search: filters.search?.trim() || undefined,
  });

  return categories.map((category) => ({
    id: String(category.id),
    name: category.name,
  }));
};
