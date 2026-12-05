import { NextResponse } from "next/server";
import { Prisma } from "@/generated/prisma/client";
import { authorizeApiRequest } from "@/lib/auth";
import { getPrisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const authorization = await authorizeApiRequest(request);
  if (!authorization.ok) return authorization.response;

  try {
    const [income, expenses, count, categories] = await Promise.all([
      getPrisma().transaction.aggregate({ where: { type: "INCOME" }, _sum: { amount: true } }),
      getPrisma().transaction.aggregate({ where: { type: "EXPENSE" }, _sum: { amount: true } }),
      getPrisma().transaction.count(),
      getPrisma().transaction.groupBy({
        by: ["category"],
        where: { type: "EXPENSE" },
        _sum: { amount: true },
        orderBy: { _sum: { amount: "desc" } },
        take: 5,
      }),
    ]);
    const incomeTotal = income._sum.amount ?? new Prisma.Decimal(0);
    const expenseTotal = expenses._sum.amount ?? new Prisma.Decimal(0);
    return NextResponse.json({
      income: incomeTotal.toString(),
      expenses: expenseTotal.toString(),
      balance: incomeTotal.minus(expenseTotal).toString(),
      count,
      categories: categories.map((item) => ({
        name: item.category,
        amount: (item._sum.amount ?? new Prisma.Decimal(0)).toString(),
      })),
    });
  } catch (error) {
    console.error("Could not load dashboard summary", error);
    return NextResponse.json({ error: "Could not load the dashboard. Check your database connection and try again." }, { status: 500 });
  }
}
