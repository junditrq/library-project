# Login Flow Implementation

File paths below are relative to the project root.

## `apps/web/next.config.ts`

```ts
import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const nextConfig: NextConfig = {
  experimental: {
    agentFeedback: true,
    authInterrupts: true,
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

const withNextIntl = createNextIntlPlugin();

export default withNextIntl(nextConfig);
```

## `apps/web/app/layout.tsx`

```tsx
import type { Metadata } from "next";
import { Geist, Geist_Mono, Noto_Sans_Arabic } from "next/font/google";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages, getTranslations } from "next-intl/server";

import { ThemeProvider } from "@/components/theme-provider";
import { DirectionProvider } from "@/components/ui/direction";
import { TooltipProvider } from "@/components/ui/tooltip";
import { defaultLocale, isLocale, localeDirection } from "@/i18n/config";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const notoArabic = Noto_Sans_Arabic({
  variable: "--font-noto-sans-arabic",
  subsets: ["arabic"],
});

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Metadata");

  return {
    title: t("title"),
    description: t("description"),
  };
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const locale = await getLocale();
  const messages = await getMessages();
  const direction = localeDirection[isLocale(locale) ? locale : defaultLocale];

  return (
    <html
      lang={locale}
      dir={direction}
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} ${notoArabic.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <NextIntlClientProvider locale={locale} messages={messages}>
          <ThemeProvider>
            <DirectionProvider direction={direction}>
              <TooltipProvider>{children}</TooltipProvider>
            </DirectionProvider>
          </ThemeProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
```

## `apps/web/app/(auth)/layout.tsx`

```tsx
import { LanguageSwitcher } from "@/components/language-switcher";
import { ThemeToggle } from "@/components/theme-toggle";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <main className="relative flex min-h-svh flex-1 flex-col items-center justify-center gap-6 p-6">
      <div className="absolute end-4 top-4 flex items-center gap-1">
        <LanguageSwitcher />
        <ThemeToggle />
      </div>
      {children}
    </main>
  );
}
```

## `apps/web/app/(auth)/login/page.tsx`

```tsx
import { getTranslations } from "next-intl/server";

import { LoginForm } from "@/components/login-form";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default async function LoginPage() {
  const t = await getTranslations("Auth");

  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle className="text-xl">{t("title")}</CardTitle>
        <CardDescription>{t("description")}</CardDescription>
      </CardHeader>
      <CardContent>
        <LoginForm />
      </CardContent>
    </Card>
  );
}
```

## `apps/web/app/unauthorized.tsx`

```tsx
import Link from "next/link";
import { getTranslations } from "next-intl/server";

import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default async function Unauthorized() {
  const t = await getTranslations("Unauthorized");

  return (
    <main className="flex min-h-svh flex-1 items-center justify-center p-6">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-xl">{t("title")}</CardTitle>
          <CardDescription>{t("description")}</CardDescription>
        </CardHeader>
        <CardContent>
          <Link href="/login" className={buttonVariants()}>
            {t("login")}
          </Link>
        </CardContent>
      </Card>
    </main>
  );
}
```

## `apps/web/app/forbidden.tsx`

```tsx
import Link from "next/link";
import { getTranslations } from "next-intl/server";

import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default async function Forbidden() {
  const t = await getTranslations("Forbidden");

  return (
    <main className="flex min-h-svh flex-1 items-center justify-center p-6">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-xl">{t("title")}</CardTitle>
          <CardDescription>{t("description")}</CardDescription>
        </CardHeader>
        <CardContent>
          <Link href="/login" className={buttonVariants()}>
            {t("login")}
          </Link>
        </CardContent>
      </Card>
    </main>
  );
}
```

## `apps/web/components/login-form.tsx`

```tsx
"use client";

import { useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { useAction } from "next-safe-action/hooks";
import { useForm } from "react-hook-form";
import { CircleAlertIcon } from "lucide-react";

import { loginAction } from "@/actions/auth";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import type { ActionErrorCode } from "@/lib/action-errors";
import { createLoginFormSchema, type LoginFormInput } from "@/lib/schemas/auth";

function loginErrorMessageKey(code: ActionErrorCode) {
  switch (code) {
    case "INVALID_CREDENTIALS":
      return "errors.invalidCredentials";
    case "NOT_OWNER":
      return "errors.notOwner";
    case "TOO_MANY_ATTEMPTS":
      return "errors.tooManyAttempts";
    case "SERVER_UNREACHABLE":
      return "errors.serverUnreachable";
    case "UNEXPECTED":
      return "errors.unexpected";
  }
}

export function LoginForm() {
  const t = useTranslations("Auth");
  const [formError, setFormError] = useState<ActionErrorCode | null>(null);

  const formSchema = useMemo(
    () =>
      createLoginFormSchema({
        phone: t("validation.phone"),
        password: t("validation.password"),
      }),
    [t],
  );

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormInput>({
    resolver: zodResolver(formSchema),
    defaultValues: { phone: "", password: "" },
  });

  const { execute, isPending } = useAction(loginAction, {
    onExecute: () => {
      setFormError(null);
    },
    onError: ({ error }) => {
      if (error.serverError) {
        setFormError(error.serverError);
      } else if (error.validationErrors) {
        setFormError("UNEXPECTED");
      }
    },
  });

  const onSubmit = handleSubmit((values) => {
    execute(values);
  });

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
      <FieldGroup>
        {formError && (
          <Alert variant="destructive">
            <CircleAlertIcon />
            <AlertTitle>{t("errorTitle")}</AlertTitle>
            <AlertDescription>
              {t(loginErrorMessageKey(formError))}
            </AlertDescription>
          </Alert>
        )}

        <Field data-invalid={!!errors.phone}>
          <FieldLabel htmlFor="phone">{t("phone")}</FieldLabel>
          <Input
            id="phone"
            type="tel"
            inputMode="numeric"
            autoComplete="tel"
            placeholder={t("phonePlaceholder")}
            aria-invalid={!!errors.phone}
            {...register("phone")}
          />
          <FieldError errors={[errors.phone]} />
        </Field>

        <Field data-invalid={!!errors.password}>
          <FieldLabel htmlFor="password">{t("password")}</FieldLabel>
          <Input
            id="password"
            type="password"
            autoComplete="current-password"
            placeholder={t("passwordPlaceholder")}
            aria-invalid={!!errors.password}
            {...register("password")}
          />
          <FieldError errors={[errors.password]} />
        </Field>

        <Button type="submit" size="lg" disabled={isPending}>
          {isPending && <Spinner />}
          <span>{isPending ? t("submitting") : t("submit")}</span>
        </Button>
      </FieldGroup>
    </form>
  );
}
```

## `apps/web/components/language-switcher.tsx`

```tsx
"use client";

import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useAction } from "next-safe-action/hooks";
import { LanguagesIcon } from "lucide-react";

import { setLocaleAction } from "@/actions/locale";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { isLocale, locales } from "@/i18n/config";

export function LanguageSwitcher() {
  const t = useTranslations("Language");
  const locale = useLocale();
  const router = useRouter();
  const { execute, isPending } = useAction(setLocaleAction, {
    onSuccess: () => {
      router.refresh();
    },
  });

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={t("label")}
            title={t("label")}
            disabled={isPending}
          />
        }
      >
        <LanguagesIcon />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuRadioGroup
          value={locale}
          onValueChange={(next) => {
            if (isLocale(next) && next !== locale) {
              execute({ locale: next });
            }
          }}
        >
          {locales.map((item) => (
            <DropdownMenuRadioItem key={item} value={item}>
              {t(item)}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
```

## `apps/web/components/theme-toggle.tsx`

```tsx
"use client";

import { useSyncExternalStore } from "react";
import { useTheme } from "next-themes";
import { useTranslations } from "next-intl";
import { MonitorIcon, MoonIcon, SunIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const subscribe = () => () => {};

export function ThemeToggle() {
  const t = useTranslations("Theme");
  const { theme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const value = mounted ? (theme ?? "system") : "system";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={t("toggle")}
            title={t("toggle")}
          />
        }
      >
        {value === "light" ? (
          <SunIcon />
        ) : value === "dark" ? (
          <MoonIcon />
        ) : (
          <MonitorIcon />
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuRadioGroup
          value={value}
          onValueChange={(next) => {
            if (next) setTheme(next);
          }}
        >
          <DropdownMenuRadioItem value="light">
            {t("light")}
          </DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="dark">
            {t("dark")}
          </DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="system">
            {t("system")}
          </DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
```

## `apps/web/components/theme-provider.tsx`

```tsx
"use client";

import { ThemeProvider as NextThemesProvider } from "next-themes";

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
    >
      {children}
    </NextThemesProvider>
  );
}
```

## `apps/web/actions/auth.ts`

```ts
"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { returnServerError } from "next-safe-action";

import { ApiServiceError, apiService } from "@/lib/api";
import {
  AUTH_COOKIE_NAME,
  authCookieOptions,
  clearAuthToken,
} from "@/lib/auth-cookie";
import type { ActionErrorCode } from "@/lib/action-errors";
import { loginInputSchema, loginResponseSchema } from "@/lib/schemas/auth";
import { protectedActionClient, publicActionClient } from "@/lib/safe-action";

function mapLoginError(error: unknown): ActionErrorCode {
  if (error instanceof ApiServiceError) {
    if (error.status === 401 || error.status === 422) {
      return "INVALID_CREDENTIALS";
    }
    if (error.status === 429) {
      return "TOO_MANY_ATTEMPTS";
    }
    if (error.status === 0) {
      return "SERVER_UNREACHABLE";
    }
  }

  console.error("Login failed:", error);
  return "UNEXPECTED";
}

export const loginAction = publicActionClient
  .inputSchema(loginInputSchema)
  .action(async ({ parsedInput }) => {
    let response: unknown;

    try {
      response = await apiService({
        url: "login",
        options: {
          method: "POST",
          body: parsedInput,
          requiresAuth: false,
        },
      });
    } catch (error) {
      returnServerError(mapLoginError(error));
    }

    const parsed = loginResponseSchema.safeParse(response);
    if (!parsed.success) {
      console.error("Unexpected login response:", parsed.error);
      returnServerError("UNEXPECTED");
    }

    if (parsed.data.user.role !== "owner") {
      returnServerError("NOT_OWNER");
    }

    const cookieStore = await cookies();
    cookieStore.set(
      AUTH_COOKIE_NAME,
      parsed.data.token,
      authCookieOptions(),
    );

    redirect("/");
  });

export const logoutAction = protectedActionClient.action(async () => {
  try {
    await apiService({
      url: "logout",
      options: { method: "POST" },
    });
  } catch (error) {
    console.error("Logout request failed:", error);
  } finally {
    await clearAuthToken();
  }

  redirect("/login");
});
```

## `apps/web/actions/locale.ts`

```ts
"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { z } from "zod";

import {
  localeCookieMaxAge,
  localeCookieName,
  locales,
} from "@/i18n/config";
import { publicActionClient } from "@/lib/safe-action";

export const setLocaleAction = publicActionClient
  .inputSchema(z.object({ locale: z.enum(locales) }))
  .action(async ({ parsedInput }) => {
    (await cookies()).set(localeCookieName, parsedInput.locale, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: localeCookieMaxAge,
    });

    revalidatePath("/", "layout");
  });
```

## `apps/web/lib/action-errors.ts`

```ts
export type ActionErrorCode =
  | "INVALID_CREDENTIALS"
  | "NOT_OWNER"
  | "TOO_MANY_ATTEMPTS"
  | "SERVER_UNREACHABLE"
  | "UNEXPECTED";
```

## `apps/web/lib/api.ts`

```ts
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

export const apiService = async ({ url, options }: ServiceProps) => {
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
    throw new ApiServiceError("API_URL is not configured", 0);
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

    if (response.status === 401) {
      throw new ApiServiceError("Unauthorized", 401);
    }

    if (response.status === 429) {
      throw new ApiServiceError("Too many requests", 429);
    }

    const data = await response.json();

    if (!response.ok) {
      console.error(response.status, data);
      throw new ApiServiceError(
        data.message || errorMessage || `API Error: ${response.statusText}`,
        response.status,
        data.errors,
      );
    }

    return data;
  } catch (error) {
    if (error instanceof ApiServiceError) throw error;

    console.error("API Service Error:", error);
    throw new ApiServiceError(errorMessage || "Network error occurred", 0);
  }
};
```

## `apps/web/lib/auth-cookie.ts`

```ts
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
  (await cookies()).set(AUTH_COOKIE_NAME, "", {
    ...authCookieOptions(),
    maxAge: 0,
  });
}
```

## `apps/web/lib/dal.ts`

```ts
import "server-only";

import { cache } from "react";
import { cookies } from "next/headers";
import { forbidden, redirect, unauthorized } from "next/navigation";

import { ApiServiceError, apiService } from "@/lib/api";
import { AUTH_COOKIE_NAME } from "@/lib/auth-cookie";
import { apiUserSchema } from "@/lib/schemas/auth";

export type SessionUser = {
	id: string;
	name: string;
};

export const verifySession = cache(async (): Promise<SessionUser> => {
	const token = (await cookies()).get(AUTH_COOKIE_NAME)?.value;
	if (!token) {
		redirect("/login");
	}

	let payload: unknown;
	try {
		payload = await apiService({ url: "me" });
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

	const parsed = apiUserSchema.safeParse(payload);
	if (!parsed.success) {
		throw new Error("Unexpected /me response");
	}

	if (parsed.data.role !== "owner") {
		forbidden();
	}

	return {
		id: String(parsed.data.id),
		name: parsed.data.name,
	};
});
```

## `apps/web/lib/safe-action.ts`

```ts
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

const requireOwner = createMiddleware<{ serverError: ActionErrorCode }>().define(
  async ({ next }) => {
    const user = await verifySession();
    return next({ ctx: { user } });
  },
);

export const protectedActionClient = publicActionClient.use(requireOwner);
```

## `apps/web/lib/schemas/auth.ts`

```ts
import { z } from "zod";

export const userRoleSchema = z.enum(["owner", "user"]);

export const apiUserSchema = z.object({
  id: z.union([z.string(), z.number()]),
  name: z.string().min(1),
  role: userRoleSchema,
});

export const loginResponseSchema = z.object({
  token: z.string().min(1),
  user: apiUserSchema,
});

export const loginInputSchema = z.object({
  phone: z.string().regex(/^\d{10}$/),
  password: z.string().min(8),
});

export function createLoginFormSchema(messages: {
  phone: string;
  password: string;
}) {
  return z.object({
    phone: z.string().regex(/^\d{10}$/, { error: messages.phone }),
    password: z.string().min(8, { error: messages.password }),
  });
}

export type LoginInput = z.infer<typeof loginInputSchema>;
export type LoginFormInput = z.infer<ReturnType<typeof createLoginFormSchema>>;
```

## `apps/web/i18n/config.ts`

```ts
export const locales = ["ar", "en"] as const;

export type AppLocale = (typeof locales)[number];

export const defaultLocale: AppLocale = "ar";
export const localeCookieName = "locale";
export const localeCookieMaxAge = 60 * 60 * 24 * 365;

export const localeDirection: Record<AppLocale, "rtl" | "ltr"> = {
  ar: "rtl",
  en: "ltr",
};

export function isLocale(value: unknown): value is AppLocale {
  return typeof value === "string" && (locales as readonly string[]).includes(value);
}
```

## `apps/web/i18n/request.ts`

```ts
import { cookies } from "next/headers";
import { getRequestConfig } from "next-intl/server";

import { defaultLocale, isLocale, localeCookieName } from "./config";

export default getRequestConfig(async () => {
  const cookieLocale = (await cookies()).get(localeCookieName)?.value;
  const locale = isLocale(cookieLocale) ? cookieLocale : defaultLocale;

  return {
    locale,
    messages: (await import(`../messages/${locale}.json`)).default,
  };
});
```

## `apps/web/messages/en.json`

```json
{
  "Common": {
    "appName": "Library Dashboard",
    "close": "Close"
  },
  "Metadata": {
    "title": "Library Dashboard",
    "description": "Manage the library from one place."
  },
  "Theme": {
    "toggle": "Change theme",
    "light": "Light",
    "dark": "Dark",
    "system": "System"
  },
  "Language": {
    "label": "Change language",
    "ar": "العربية",
    "en": "English"
  },
  "Nav": {
    "navigation": "Navigation",
    "home": "Home",
    "toggleSidebar": "Toggle sidebar",
    "sidebarTitle": "Library Dashboard",
    "sidebarDescription": "Main navigation"
  },
  "Auth": {
    "title": "Sign in",
    "description": "Sign in with the owner account to manage the library.",
    "phone": "Phone number",
    "phonePlaceholder": "09xxxxxxxx",
    "password": "Password",
    "passwordPlaceholder": "Enter your password",
    "submit": "Sign in",
    "submitting": "Signing in...",
    "logout": "Sign out",
    "loggingOut": "Signing out...",
    "errorTitle": "Couldn't sign in",
    "validation": {
      "phone": "Enter a 10-digit phone number.",
      "password": "Password must be at least 8 characters."
    },
    "errors": {
      "invalidCredentials": "Incorrect phone number or password.",
      "notOwner": "This account doesn't have owner access.",
      "tooManyAttempts": "Too many attempts. Please wait and try again.",
      "serverUnreachable": "Can't reach the server. Check your connection and try again.",
      "unexpected": "Something went wrong. Please try again."
    }
  },
  "Dashboard": {
    "title": "Welcome, {name}",
    "description": "Use the sidebar to manage the library."
  },
  "Unauthorized": {
    "title": "Sign in required",
    "description": "Your session is missing or has expired. Sign in to continue.",
    "login": "Go to sign in"
  },
  "Forbidden": {
    "title": "Access denied",
    "description": "This area is only available to the library owner account.",
    "login": "Sign in with another account"
  }
}
```

## `apps/web/messages/ar.json`

```json
{
  "Common": {
    "appName": "لوحة تحكم المكتبة",
    "close": "إغلاق"
  },
  "Metadata": {
    "title": "لوحة تحكم المكتبة",
    "description": "أدر المكتبة من مكان واحد."
  },
  "Theme": {
    "toggle": "تغيير المظهر",
    "light": "فاتح",
    "dark": "داكن",
    "system": "النظام"
  },
  "Language": {
    "label": "تغيير اللغة",
    "ar": "العربية",
    "en": "English"
  },
  "Nav": {
    "navigation": "التنقل",
    "home": "الرئيسية",
    "toggleSidebar": "تبديل الشريط الجانبي",
    "sidebarTitle": "لوحة تحكم المكتبة",
    "sidebarDescription": "التنقل الرئيسي"
  },
  "Auth": {
    "title": "تسجيل الدخول",
    "description": "سجّل الدخول بحساب المالك لإدارة المكتبة.",
    "phone": "رقم الهاتف",
    "phonePlaceholder": "09xxxxxxxx",
    "password": "كلمة المرور",
    "passwordPlaceholder": "أدخل كلمة المرور",
    "submit": "تسجيل الدخول",
    "submitting": "جارٍ تسجيل الدخول...",
    "logout": "تسجيل الخروج",
    "loggingOut": "جارٍ تسجيل الخروج...",
    "errorTitle": "تعذّر تسجيل الدخول",
    "validation": {
      "phone": "أدخل رقم هاتف من 10 أرقام.",
      "password": "يجب أن تتكون كلمة المرور من 8 أحرف على الأقل."
    },
    "errors": {
      "invalidCredentials": "رقم الهاتف أو كلمة المرور غير صحيحة.",
      "notOwner": "هذا الحساب لا يملك صلاحية المالك.",
      "tooManyAttempts": "محاولات كثيرة جدًا. انتظر قليلًا ثم حاول مرة أخرى.",
      "serverUnreachable": "تعذّر الوصول إلى الخادم. تحقق من اتصالك ثم حاول مرة أخرى.",
      "unexpected": "حدث خطأ ما. حاول مرة أخرى."
    }
  },
  "Dashboard": {
    "title": "مرحبًا بعودتك، {name}",
    "description": "استخدم الشريط الجانبي لإدارة المكتبة."
  },
  "Unauthorized": {
    "title": "يلزم تسجيل الدخول",
    "description": "جلستك غير موجودة أو انتهت صلاحيتها. سجّل الدخول للمتابعة.",
    "login": "الانتقال إلى تسجيل الدخول"
  },
  "Forbidden": {
    "title": "تم رفض الوصول",
    "description": "هذا القسم متاح فقط لحساب مالك المكتبة.",
    "login": "تسجيل الدخول بحساب آخر"
  }
}
```
