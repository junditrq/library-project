import { verifySession } from "@/lib/dal";

export default async function DashboardPage() {
  await verifySession();

  return <p>main</p>;
}
