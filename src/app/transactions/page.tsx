import SpendlyApp from "@/components/SpendlyApp";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";

export default async function TransactionsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");
  return <SpendlyApp view="transactions" user={user} />;
}
