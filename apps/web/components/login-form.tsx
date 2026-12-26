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

const LOGIN_ERROR_MESSAGE_KEYS: Record<ActionErrorCode, string> = {
  INVALID_CREDENTIALS: "errors.invalidCredentials",
  NOT_OWNER: "errors.notOwner",
  TOO_MANY_ATTEMPTS: "errors.tooManyAttempts",
  SERVER_UNREACHABLE: "errors.serverUnreachable",
  NOT_ENOUGH_STOCK: "errors.unexpected",
  UNEXPECTED: "errors.unexpected",
};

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
              {t(LOGIN_ERROR_MESSAGE_KEYS[formError])}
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
