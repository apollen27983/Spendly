import { redirect } from "next/navigation";
import SpendlyApp from "@/components/SpendlyApp";
import { getCurrentUser } from "@/lib/auth";

export default async function UsersPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");
  if (user.role !== "OWNER") redirect("/");
  return <SpendlyApp view="users" user={user} />;
}
