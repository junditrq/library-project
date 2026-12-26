import { DashboardShell } from "@/components/dashboard-shell";
import { verifySession } from "@/lib/dal";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await verifySession();

  return <DashboardShell user={user}>{children}</DashboardShell>;
}
