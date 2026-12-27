"use client";

import { useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { useAction } from "next-safe-action/hooks";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { CircleAlertIcon, PlusIcon, XIcon } from "lucide-react";

import { createCategoryAction } from "@/actions/categories";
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
import { Spinner } from "@/components/ui/spinner";
import {
  createCategoryFormDefaults,
  createCategoryFormSchema,
  toCreateCategoryInput,
  type CategoryFormInput,
} from "@/lib/schemas/categories";

export function AddCategoryDialog() {
  const t = useTranslations("Categories");
  const tCommon = useTranslations("Common");
  const [open, setOpen] = useState(false);
  const [formError, setFormError] = useState(false);

  const formSchema = useMemo(
    () =>
      createCategoryFormSchema({
        nameRequired: t("form.validation.nameRequired"),
        nameTooLong: t("form.validation.nameTooLong"),
      }),
    [t],
  );

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CategoryFormInput>({
    resolver: zodResolver(formSchema),
    defaultValues: createCategoryFormDefaults(),
  });

  function resetDialog() {
    reset(createCategoryFormDefaults());
    setFormError(false);
  }

  const { execute, isPending } = useAction(createCategoryAction, {
    onExecute: () => {
      setFormError(false);
    },
    onSuccess: () => {
      toast.success(t("toasts.created"));
      setOpen(false);
      resetDialog();
    },
    onError: () => {
      setFormError(true);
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

  const onSubmit = handleSubmit((values) => {
    execute(toCreateCategoryInput(values));
  });

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger render={<Button />}>
        <PlusIcon data-icon="inline-start" />
        <span>{t("addCategory")}</span>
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
              <AlertDescription>{t("errors.unexpected")}</AlertDescription>
            </Alert>
          ) : null}

          <FieldGroup>
            <Field
              dir="rtl"
              lang="ar"
              data-invalid={Boolean(errors.translations?.ar?.name)}
            >
              <FieldLabel htmlFor="category-ar-name">
                {t("form.translations.ar.name")}
              </FieldLabel>
              <Input
                id="category-ar-name"
                dir="rtl"
                lang="ar"
                placeholder={t("form.translations.ar.namePlaceholder")}
                autoComplete="off"
                aria-invalid={Boolean(errors.translations?.ar?.name)}
                {...register("translations.ar.name")}
              />
              <FieldError errors={[errors.translations?.ar?.name]} />
            </Field>

            <Field
              dir="ltr"
              lang="en"
              data-invalid={Boolean(errors.translations?.en?.name)}
            >
              <FieldLabel htmlFor="category-en-name">
                {t("form.translations.en.name")}
              </FieldLabel>
              <Input
                id="category-en-name"
                dir="ltr"
                lang="en"
                placeholder={t("form.translations.en.namePlaceholder")}
                autoComplete="off"
                aria-invalid={Boolean(errors.translations?.en?.name)}
                {...register("translations.en.name")}
              />
              <FieldError errors={[errors.translations?.en?.name]} />
            </Field>
          </FieldGroup>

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
