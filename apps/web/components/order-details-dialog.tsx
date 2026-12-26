"use client";

import { useFormatter, useTranslations } from "next-intl";
import { RotateCcwIcon, XIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";
import { parseApiDate } from "@/lib/dates";
import type { Order } from "@/lib/dal";

const PAYMENT_METHOD_LABEL_KEYS: Record<Order["paymentMethod"], string> = {
  cash: "paymentMethods.cash",
  card: "paymentMethods.card",
};

type OrderDetailsDialogProps = {
  order: Order | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  pendingItemId: string | null;
  onReturnItem: (orderId: string, itemId: string) => void;
};

export function OrderDetailsDialog({
  order,
  open,
  onOpenChange,
  pendingItemId,
  onReturnItem,
}: OrderDetailsDialogProps) {
  const t = useTranslations("Orders");
  const tCommon = useTranslations("Common");
  const format = useFormatter();

  if (!order) {
    return null;
  }

  const canReturnItems = order.status === "sent" || order.status === "received";

  function formatReturnDate(value: string) {
    const date = parseApiDate(value);
    if (!date) {
      return value;
    }

    return format.dateTime(date, {
      dateStyle: "medium",
      timeZone: "UTC",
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
              <DialogTitle>{t("details.title", { id: order.id })}</DialogTitle>
              <DialogDescription>
                {t("details.description", { borrower: order.borrowerName })}
              </DialogDescription>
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

        <div className="flex flex-col gap-4">
          <section className="flex flex-col gap-2">
            <h2 className="text-sm font-medium">{t("details.items")}</h2>
            <ul className="flex flex-col gap-2">
              {order.items.map((item) => (
                <li
                  key={item.id}
                  className="flex flex-col gap-2 rounded-lg border p-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 flex-col gap-1">
                      <span className="font-medium">
                        {item.bookTitle ?? t("untitledBook")}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {t("details.quantity", { quantity: item.quantity })}
                      </span>
                    </div>
                    {item.returnedAt !== null ? (
                      <Badge variant="secondary">{t("details.returned")}</Badge>
                    ) : canReturnItems ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={pendingItemId !== null}
                        onClick={() => onReturnItem(order.id, item.id)}
                      >
                        {pendingItemId === item.id ? (
                          <Spinner />
                        ) : (
                          <RotateCcwIcon />
                        )}
                        <span>{t("details.markReturned")}</span>
                      </Button>
                    ) : null}
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {t("details.returnDate", {
                      date: formatReturnDate(item.returnDate),
                    })}
                  </p>
                </li>
              ))}
            </ul>
          </section>

          <dl className="grid gap-3 rounded-lg bg-muted/50 p-3 text-sm sm:grid-cols-2">
            <div className="flex flex-col gap-1">
              <dt className="text-muted-foreground">
                {t("details.deliveryAddress")}
              </dt>
              <dd>{order.deliveryAddress}</dd>
            </div>
            <div className="flex flex-col gap-1">
              <dt className="text-muted-foreground">
                {t("details.paymentMethod")}
              </dt>
              <dd>{t(PAYMENT_METHOD_LABEL_KEYS[order.paymentMethod])}</dd>
            </div>
          </dl>
        </div>
      </DialogContent>
    </Dialog>
  );
}
