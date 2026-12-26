import { getTranslations } from "next-intl/server";

import { OrdersTable } from "@/components/orders-table";
import { getOrders } from "@/lib/dal";

export default async function DashboardPage() {
  const [orders, t] = await Promise.all([
    getOrders(),
    getTranslations("Orders"),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
        <p className="text-sm text-muted-foreground">{t("description")}</p>
      </div>
      <OrdersTable orders={orders} />
    </div>
  );
}
