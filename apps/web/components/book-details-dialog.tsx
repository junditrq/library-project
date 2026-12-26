"use client";

import { useFormatter, useTranslations } from "next-intl";
import { XIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { Book } from "@/lib/dal";

type BookDetailsDialogProps = {
  book: Book | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function BookDetailsDialog({
  book,
  open,
  onOpenChange,
}: BookDetailsDialogProps) {
  const t = useTranslations("Books");
  const tCommon = useTranslations("Common");
  const format = useFormatter();

  if (!book) {
    return null;
  }

  function formatPrice(value: string) {
    const price = Number(value);
    if (!Number.isFinite(price)) {
      return value;
    }

    return format.number(price, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="max-h-[calc(100svh-2rem)] overflow-y-auto sm:max-w-lg"
      >
        <DialogHeader>
          <div className="flex items-start justify-between gap-4">
            <div className="flex flex-col gap-1.5">
              <DialogTitle>{t("details.title")}</DialogTitle>
              <DialogDescription>{t("details.subtitle")}</DialogDescription>
            </div>
            <DialogClose
              render={
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={tCommon("close")}
                  title={tCommon("close")}
                />
              }
            >
              <XIcon />
            </DialogClose>
          </div>
        </DialogHeader>

        <dl className="grid gap-3 rounded-lg bg-muted/50 p-3 text-sm sm:grid-cols-2">
          <div className="flex flex-col gap-1">
            <dt className="text-muted-foreground">{t("details.titleLabel")}</dt>
            <dd>{book.title ?? t("untitledBook")}</dd>
          </div>
          <div className="flex flex-col gap-1">
            <dt className="text-muted-foreground">{t("details.author")}</dt>
            <dd>{book.authorName ?? t("unknownAuthor")}</dd>
          </div>
          <div className="flex flex-col gap-1">
            <dt className="text-muted-foreground">{t("details.category")}</dt>
            <dd>{book.categoryName ?? t("uncategorized")}</dd>
          </div>
          <div className="flex flex-col gap-1">
            <dt className="text-muted-foreground">{t("details.quantity")}</dt>
            <dd>
              <span dir="ltr" className="tabular-nums">
                {format.number(book.availableQuantity)}
              </span>
            </dd>
          </div>
          <div className="flex flex-col gap-1">
            <dt className="text-muted-foreground">{t("details.price")}</dt>
            <dd>
              <span dir="ltr" className="tabular-nums">
                {formatPrice(book.price)}
              </span>
            </dd>
          </div>
          <div className="flex flex-col gap-1 sm:col-span-2">
            <dt className="text-muted-foreground">
              {t("details.description")}
            </dt>
            <dd className="whitespace-pre-wrap">
              {book.description ?? t("details.noDescription")}
            </dd>
          </div>
        </dl>
      </DialogContent>
    </Dialog>
  );
}
