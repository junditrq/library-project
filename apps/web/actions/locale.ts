"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { z } from "zod";

import { localeCookieMaxAge, localeCookieName, locales } from "@/i18n/config";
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
