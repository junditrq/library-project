import "server-only";
import { cookies } from "next/headers";
import { getLocale } from "next-intl/server";

import { AUTH_COOKIE_NAME } from "@/lib/auth-cookie";

const API_URL = process.env.API_URL; // http://127.0.0.1:8000/api

interface ServiceProps {
  url: string;
  options?: ServiceOptions;
}

interface ServiceOptions {
  method?: "GET" | "POST" | "PUT" | "DELETE" | "PATCH";
  body?: unknown; // FormData or JSON
  headers?: Record<string, string>;
  params?: Record<string, string | number | boolean | undefined | null>;
  errorMessage?: string;
  tags?: string[];
  requiresAuth?: boolean;
}

export class ApiServiceError extends Error {
  constructor(
    message: string,
    public status: number,
    public errors?: Record<string, string[]>,
  ) {
    super(message);
    this.name = "ApiServiceError";
  }
}

export const apiService = async ({
  url,
  options,
}: ServiceProps): Promise<unknown> => {
  const {
    method = "GET",
    body,
    headers,
    params,
    errorMessage,
    tags,
    requiresAuth = true,
  } = options || {};

  const defaultHeaders: Record<string, string> = {
    Accept: "application/json",
    "Accept-Language": await getLocale(),
  };

  const isFormData =
    typeof FormData !== "undefined" && body instanceof FormData;
  if (!isFormData) {
    defaultHeaders["Content-Type"] = "application/json";
  }

  if (requiresAuth) {
    const token = (await cookies()).get(AUTH_COOKIE_NAME)?.value;
    if (token) {
      defaultHeaders.Authorization = `Bearer ${token}`;
    }
  }

  if (!API_URL) {
    throw new Error("API_URL is not configured");
  }

  const fullUrl = new URL(`${API_URL}/${url}`);
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        fullUrl.searchParams.append(key, String(value));
      }
    });
  }

  try {
    const response = await fetch(fullUrl, {
      method,
      body: body ? (isFormData ? body : JSON.stringify(body)) : undefined,
      headers: { ...defaultHeaders, ...headers },
      next: { tags },
    });

    const data: unknown = await response.json().catch(() => null);

    if (!response.ok) {
      console.error(response.status, data);

      const responseBody =
        typeof data === "object" && data !== null
          ? (data as Record<string, unknown>)
          : null;
      const message =
        typeof responseBody?.message === "string" &&
        responseBody.message.length > 0
          ? responseBody.message
          : errorMessage ||
            `API Error: ${response.statusText || response.status}`;
      const errors =
        responseBody?.errors &&
        typeof responseBody.errors === "object" &&
        !Array.isArray(responseBody.errors)
          ? (responseBody.errors as Record<string, string[]>)
          : undefined;

      throw new ApiServiceError(message, response.status, errors);
    }

    if (data === null) {
      throw new ApiServiceError("Invalid JSON response", 502);
    }

    return data;
  } catch (error) {
    if (error instanceof ApiServiceError) throw error;

    console.error("API Service Error:", error);
    throw new ApiServiceError(errorMessage || "Network error occurred", 0);
  }
};
