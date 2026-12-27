"use client";

import { useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { useAction } from "next-safe-action/hooks";
import {
  Controller,
  useForm,
  type FieldErrors,
} from "react-hook-form";
import { toast } from "sonner";
import { CircleAlertIcon, PlusIcon, XIcon } from "lucide-react";

import { createBookAction } from "@/actions/books";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import type { ActionErrorCode } from "@/lib/action-errors";
import type { Category } from "@/lib/dal";
import {
  createBookFormDefaults,
  createBookFormSchema,
  toCreateBookInput,
  type BookFormInput,
} from "@/lib/schemas/books";
import { cn } from "@/lib/utils";

const LANGUAGES = ["ar", "en"] as const;
type BookLanguage = (typeof LANGUAGES)[number];

const LANGUAGE_DIRECTION: Record<BookLanguage, "rtl" | "ltr"> = {
  ar: "rtl",
  en: "ltr",
};

const ERROR_MESSAGE_KEYS: Record<ActionErrorCode, string> = {
  INVALID_CREDENTIALS: "errors.unexpected",
  NOT_OWNER: "errors.unexpected",
  TOO_MANY_ATTEMPTS: "errors.tooManyAttempts",
  SERVER_UNREACHABLE: "errors.serverUnreachable",
  NOT_ENOUGH_STOCK: "errors.unexpected",
  UNEXPECTED: "errors.unexpected",
};

function languageHasErrors(
  language: BookLanguage,
  fieldErrors: FieldErrors<BookFormInput>,
) {
  const translationErrors = fieldErrors.translations?.[language];

  return Boolean(
    translationErrors?.title ||
      translationErrors?.author_name ||
      translationErrors?.description,
  );
}

export function AddBookDialog({ categories }: { categories: Category[] }) {
  const t = useTranslations("Books");
  const tCommon = useTranslations("Common");
  const [open, setOpen] = useState(false);
  const [activeLanguage, setActiveLanguage] =
    useState<BookLanguage>("ar");
  const [formError, setFormError] = useState<ActionErrorCode | null>(null);

  const formSchema = useMemo(
    () =>
      createBookFormSchema({
        categoryRequired: t("form.validation.categoryRequired"),
        quantityInvalid: t("form.validation.quantityInvalid"),
        priceInvalid: t("form.validation.priceInvalid"),
        titleRequired: t("form.validation.titleRequired"),
        titleTooLong: t("form.validation.titleTooLong"),
        authorRequired: t("form.validation.authorRequired"),
        authorTooLong: t("form.validation.authorTooLong"),
      }),
    [t],
  );

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<BookFormInput>({
    resolver: zodResolver(formSchema),
    defaultValues: createBookFormDefaults(),
    shouldUnregister: false,
  });

  function resetDialog() {
    reset(createBookFormDefaults());
    setActiveLanguage("ar");
    setFormError(null);
  }

  const { execute, isPending } = useAction(createBookAction, {
    onExecute: () => {
      setFormError(null);
    },
    onSuccess: () => {
      toast.success(t("toasts.created"));
      setOpen(false);
      resetDialog();
    },
    onError: ({ error }) => {
      if (error.serverError) {
        setFormError(error.serverError);
      } else if (error.validationErrors) {
        setFormError("UNEXPECTED");
      }
    },
  });

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen && isPending) {
      return;
    }

    setOpen(nextOpen);

    if (!nextOpen) {
      resetDialog();
    }
  }

  const onSubmit = handleSubmit(
    (values) => {
      execute(toCreateBookInput(values));
    },
    (invalidErrors) => {
      if (languageHasErrors(activeLanguage, invalidErrors)) {
        return;
      }

      const otherLanguage: BookLanguage =
        activeLanguage === "ar" ? "en" : "ar";

      if (languageHasErrors(otherLanguage, invalidErrors)) {
        setActiveLanguage(otherLanguage);
      }
    },
  );

  const arHasErrors = languageHasErrors("ar", errors);
  const enHasErrors = languageHasErrors("en", errors);
  const categoryItems: Record<string, string> = Object.fromEntries(
    categories.map((category) => [
      category.id,
      category.name ?? t("uncategorized"),
    ]),
  );

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger render={<Button />}>
        <PlusIcon data-icon="inline-start" />
        <span>{t("addBook")}</span>
      </DialogTrigger>
      <DialogContent
        showCloseButton={false}
        className="max-h-[calc(100svh-2rem)] overflow-y-auto sm:max-w-lg"
      >
        <DialogHeader>
          <div className="flex items-start justify-between gap-4">
            <div className="flex flex-col gap-1.5">
              <DialogTitle>{t("form.heading")}</DialogTitle>
              <DialogDescription>{t("form.description")}</DialogDescription>
            </div>
            <DialogClose
              render={
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={tCommon("close")}
                  title={tCommon("close")}
                  disabled={isPending}
                />
              }
            >
              <XIcon />
            </DialogClose>
          </div>
        </DialogHeader>

        <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
          {formError ? (
            <Alert variant="destructive">
              <CircleAlertIcon />
              <AlertTitle>{t("errors.title")}</AlertTitle>
              <AlertDescription>
                {t(ERROR_MESSAGE_KEYS[formError])}
              </AlertDescription>
            </Alert>
          ) : null}

          <FieldGroup>
            <Controller
              control={control}
              name="category_id"
              render={({ field }) => (
                <Field data-invalid={Boolean(errors.category_id)}>
                  <FieldLabel htmlFor="book-category">
                    {t("form.category")}
                  </FieldLabel>
                  <Select
                    items={categoryItems}
                    name={field.name}
                    value={field.value || null}
                    onValueChange={(value) => {
                      field.onChange(typeof value === "string" ? value : "");
                    }}
                  >
                    <SelectTrigger
                      id="book-category"
                      className="w-full"
                      aria-invalid={Boolean(errors.category_id)}
                    >
                      <SelectValue placeholder={t("form.categoryPlaceholder")} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        {categories.map((category) => (
                          <SelectItem key={category.id} value={category.id}>
                            {category.name ?? t("uncategorized")}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                  <FieldError errors={[errors.category_id]} />
                </Field>
              )}
            />

            <Field data-invalid={Boolean(errors.available_quantity)}>
              <FieldLabel htmlFor="book-quantity">
                {t("form.quantity")}
              </FieldLabel>
              <Input
                id="book-quantity"
                type="number"
                min={0}
                step={1}
                inputMode="numeric"
                dir="ltr"
                placeholder={t("form.quantityPlaceholder")}
                autoComplete="off"
                aria-invalid={Boolean(errors.available_quantity)}
                {...register("available_quantity")}
              />
              <FieldError errors={[errors.available_quantity]} />
            </Field>

            <Field data-invalid={Boolean(errors.price)}>
              <FieldLabel htmlFor="book-price">
                {t("form.price")}
              </FieldLabel>
              <Input
                id="book-price"
                type="number"
                min={0}
                step={0.01}
                inputMode="decimal"
                dir="ltr"
                placeholder={t("form.pricePlaceholder")}
                autoComplete="off"
                aria-invalid={Boolean(errors.price)}
                {...register("price")}
              />
              <FieldError errors={[errors.price]} />
            </Field>
          </FieldGroup>

          <Tabs
            value={activeLanguage}
            onValueChange={(value) => {
              if (value === "ar" || value === "en") {
                setActiveLanguage(value);
              }
            }}
            className="gap-4"
          >
            <TabsList
              aria-label={t("form.tabsLabel")}
              className="w-full"
            >
              {LANGUAGES.map((language) => {
                const hasErrors =
                  language === "ar" ? arHasErrors : enHasErrors;

                return (
                  <TabsTrigger
                    key={language}
                    value={language}
                    aria-invalid={hasErrors || undefined}
                    className={cn(hasErrors && "text-destructive")}
                  >
                    <span>{t(`form.languages.${language}`)}</span>
                    {hasErrors ? (
                      <>
                        <CircleAlertIcon
                          aria-hidden
                          className="text-destructive"
                        />
                        <span className="sr-only">{t("form.hasErrors")}</span>
                      </>
                    ) : null}
                  </TabsTrigger>
                );
              })}
            </TabsList>

            {LANGUAGES.map((language) => {
              const direction = LANGUAGE_DIRECTION[language];
              const translationErrors = errors.translations?.[language];

              return (
                <TabsContent
                  key={language}
                  value={language}
                  keepMounted
                  dir={direction}
                  lang={language}
                >
                  <FieldGroup>
                    <Field data-invalid={Boolean(translationErrors?.title)}>
                      <FieldLabel htmlFor={`book-${language}-title`}>
                        {t(`form.translations.${language}.title`)}
                      </FieldLabel>
                      <Input
                        id={`book-${language}-title`}
                        dir={direction}
                        lang={language}
                        placeholder={t(
                          `form.translations.${language}.titlePlaceholder`,
                        )}
                        autoComplete="off"
                        aria-invalid={Boolean(translationErrors?.title)}
                        {...register(`translations.${language}.title`)}
                      />
                      <FieldError errors={[translationErrors?.title]} />
                    </Field>

                    <Field
                      data-invalid={Boolean(translationErrors?.author_name)}
                    >
                      <FieldLabel htmlFor={`book-${language}-author`}>
                        {t(`form.translations.${language}.author`)}
                      </FieldLabel>
                      <Input
                        id={`book-${language}-author`}
                        dir={direction}
                        lang={language}
                        placeholder={t(
                          `form.translations.${language}.authorPlaceholder`,
                        )}
                        autoComplete="off"
                        aria-invalid={Boolean(translationErrors?.author_name)}
                        {...register(`translations.${language}.author_name`)}
                      />
                      <FieldError errors={[translationErrors?.author_name]} />
                    </Field>

                    <Field
                      data-invalid={Boolean(translationErrors?.description)}
                    >
                      <FieldLabel htmlFor={`book-${language}-description`}>
                        {t(
                          `form.translations.${language}.descriptionOptional`,
                        )}
                      </FieldLabel>
                      <Textarea
                        id={`book-${language}-description`}
                        rows={3}
                        dir={direction}
                        lang={language}
                        placeholder={t(
                          `form.translations.${language}.descriptionPlaceholder`,
                        )}
                        aria-invalid={Boolean(translationErrors?.description)}
                        {...register(`translations.${language}.description`)}
                      />
                      <FieldError errors={[translationErrors?.description]} />
                    </Field>
                  </FieldGroup>
                </TabsContent>
              );
            })}
          </Tabs>

          <DialogFooter>
            <DialogClose
              render={
                <Button
                  type="button"
                  variant="outline"
                  disabled={isPending}
                />
              }
            >
              {t("form.cancel")}
            </DialogClose>
            <Button type="submit" disabled={isPending}>
              {isPending ? <Spinner /> : <PlusIcon data-icon="inline-start" />}
              <span>
                {isPending ? t("form.submitting") : t("form.submit")}
              </span>
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
