"use client";

import { useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { useAction } from "next-safe-action/hooks";
import { toast } from "sonner";
import {
  BanknoteIcon,
  EllipsisIcon,
  PackageCheckIcon,
  SendIcon,
} from "lucide-react";

import {
  returnOrderItemAction,
  updateOrderStatusAction,
  updatePaymentStatusAction,
} from "@/actions/orders";
import { ClickableTableRow } from "@/components/clickable-table-row";
import { OrderDetailsDialog } from "@/components/order-details-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { ActionErrorCode } from "@/lib/action-errors";
import { parseApiDateTime } from "@/lib/dates";
import type { Order } from "@/lib/dal";

const STATUS_LABEL_KEYS: Record<Order["status"], string> = {
  pending: "statuses.pending",
  sent: "statuses.sent",
  received: "statuses.received",
};

const PAYMENT_STATUS_LABEL_KEYS: Record<Order["paymentStatus"], string> = {
  unpaid: "paymentStatuses.unpaid",
  paid: "paymentStatuses.paid",
};

const PAYMENT_METHOD_LABEL_KEYS: Record<Order["paymentMethod"], string> = {
  cash: "paymentMethods.cash",
  card: "paymentMethods.card",
};

const STATUS_BADGE_VARIANTS: Record<
  Order["status"],
  "outline" | "secondary" | "default"
> = {
  pending: "outline",
  sent: "secondary",
  received: "default",
};

const PAYMENT_BADGE_VARIANTS: Record<
  Order["paymentStatus"],
  "destructive" | "secondary"
> = {
  unpaid: "destructive",
  paid: "secondary",
};

const STATUS_TOAST_KEYS: Record<Order["status"], string> = {
  pending: "toasts.statusUpdated",
  sent: "toasts.markedSent",
  received: "toasts.markedReceived",
};

const PAYMENT_TOAST_KEYS: Record<Order["paymentStatus"], string> = {
  unpaid: "toasts.paymentUpdated",
  paid: "toasts.markedPaid",
};

const ERROR_MESSAGE_KEYS: Partial<Record<ActionErrorCode, string>> = {
  TOO_MANY_ATTEMPTS: "errors.tooManyAttempts",
  SERVER_UNREACHABLE: "errors.serverUnreachable",
  NOT_ENOUGH_STOCK: "errors.notEnoughStock",
  UNEXPECTED: "errors.unexpected",
};

function errorMessageKey(code?: ActionErrorCode) {
  return (code && ERROR_MESSAGE_KEYS[code]) || "errors.unexpected";
}

export function OrdersTable({ orders }: { orders: Order[] }) {
  const t = useTranslations("Orders");
  const format = useFormatter();
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [pendingItemId, setPendingItemId] = useState<string | null>(null);

  const { execute: updateStatus, isPending: isUpdatingStatus } = useAction(
    updateOrderStatusAction,
    {
      onSuccess: ({ input }) => {
        toast.success(t(STATUS_TOAST_KEYS[input.status]));
      },
      onError: ({ error }) => {
        toast.error(t(errorMessageKey(error.serverError)));
      },
    },
  );

  const { execute: updatePayment, isPending: isUpdatingPayment } = useAction(
    updatePaymentStatusAction,
    {
      onSuccess: ({ input }) => {
        toast.success(t(PAYMENT_TOAST_KEYS[input.paymentStatus]));
      },
      onError: ({ error }) => {
        toast.error(t(errorMessageKey(error.serverError)));
      },
    },
  );

  const { execute: markReturned, isPending: isReturningItem } = useAction(
    returnOrderItemAction,
    {
      onSuccess: () => {
        setPendingItemId(null);
        toast.success(t("toasts.itemReturned"));
      },
      onError: ({ error }) => {
        setPendingItemId(null);
        toast.error(t(errorMessageKey(error.serverError)));
      },
    },
  );

  const isMutating = isUpdatingStatus || isUpdatingPayment || isReturningItem;
  const selectedOrder =
    orders.find((order) => order.id === selectedOrderId) ?? null;

  function formatCreatedAt(value: string) {
    const date = parseApiDateTime(value);
    if (!date) {
      return value;
    }

    return format.dateTime(date, {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "UTC",
    });
  }

  function handleReturnItem(orderId: string, itemId: string) {
    setPendingItemId(itemId);
    markReturned({ orderId, itemId });
  }

  return (
    <>
      <div className="overflow-hidden rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("columns.borrower")}</TableHead>
              <TableHead>{t("columns.date")}</TableHead>
              <TableHead>{t("columns.location")}</TableHead>
              <TableHead>{t("columns.status")}</TableHead>
              <TableHead>{t("columns.payment")}</TableHead>
              <TableHead>{t("columns.paymentMethod")}</TableHead>
              <TableHead>{t("columns.returnedBooks")}</TableHead>
              <TableHead>{t("columns.overdue")}</TableHead>
              <TableHead className="text-end">{t("columns.actions")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {orders.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={9}
                  className="h-24 text-center text-muted-foreground"
                >
                  {t("empty")}
                </TableCell>
              </TableRow>
            ) : (
              orders.map((order) => {
                const hasActions =
                  order.status === "pending" ||
                  order.status === "sent" ||
                  order.paymentStatus === "unpaid";

                return (
                  <ClickableTableRow
                    key={order.id}
                    label={t("actions.openDetails", { id: order.id })}
                    onActivate={() => setSelectedOrderId(order.id)}
                  >
                    <TableCell className="font-medium">
                      {order.borrowerName}
                    </TableCell>
                    <TableCell>{formatCreatedAt(order.createdAt)}</TableCell>
                    <TableCell className="max-w-56 whitespace-normal">
                      {order.deliveryAddress}
                    </TableCell>
                    <TableCell>
                      <Badge variant={STATUS_BADGE_VARIANTS[order.status]}>
                        {t(STATUS_LABEL_KEYS[order.status])}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={PAYMENT_BADGE_VARIANTS[order.paymentStatus]}
                      >
                        {t(PAYMENT_STATUS_LABEL_KEYS[order.paymentStatus])}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">
                        {t(PAYMENT_METHOD_LABEL_KEYS[order.paymentMethod])}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <span dir="ltr" className="tabular-nums">
                        {`${order.returnedBooks}/${order.totalBooks}`}
                      </span>
                    </TableCell>
                    <TableCell>
                      {order.isOverdue ? (
                        <Badge variant="warning">{t("overdue")}</Badge>
                      ) : null}
                    </TableCell>
                    <TableCell className="text-end">
                      {hasActions ? (
                        <DropdownMenu>
                          <DropdownMenuTrigger
                            render={
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                aria-label={t("actions.menu")}
                                title={t("actions.menu")}
                                disabled={isMutating}
                              />
                            }
                          >
                            <EllipsisIcon />
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            {order.status === "pending" && (
                              <DropdownMenuItem
                                disabled={isMutating}
                                onClick={() =>
                                  updateStatus({
                                    orderId: order.id,
                                    status: "sent",
                                  })
                                }
                              >
                                <SendIcon />
                                {t("actions.markSent")}
                              </DropdownMenuItem>
                            )}
                            {order.status === "sent" && (
                              <DropdownMenuItem
                                disabled={isMutating}
                                onClick={() =>
                                  updateStatus({
                                    orderId: order.id,
                                    status: "received",
                                  })
                                }
                              >
                                <PackageCheckIcon />
                                {t("actions.markReceived")}
                              </DropdownMenuItem>
                            )}
                            {order.paymentStatus === "unpaid" && (
                              <DropdownMenuItem
                                disabled={isMutating}
                                onClick={() =>
                                  updatePayment({
                                    orderId: order.id,
                                    paymentStatus: "paid",
                                  })
                                }
                              >
                                <BanknoteIcon />
                                {t("actions.markPaid")}
                              </DropdownMenuItem>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      ) : null}
                    </TableCell>
                  </ClickableTableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      <OrderDetailsDialog
        order={selectedOrder}
        open={selectedOrder !== null}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedOrderId(null);
          }
        }}
        pendingItemId={pendingItemId}
        onReturnItem={handleReturnItem}
      />
    </>
  );
}
