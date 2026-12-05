import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@/generated/prisma/client";
import { authorizeApiRequest } from "@/lib/auth";
import { getPrisma } from "@/lib/prisma";
import { transactionSchema } from "@/lib/transaction-validation";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const authorization = await authorizeApiRequest(request);
  if (!authorization.ok) return authorization.response;

  const searchParams = request.nextUrl.searchParams;
  const type = searchParams.get("type");
  const category = searchParams.get("category");
  const search = searchParams.get("search")?.trim();
  const where: Prisma.TransactionWhereInput = {};

  if (type === "INCOME" || type === "EXPENSE") where.type = type;
  if (category) where.category = category;
  if (search) {
    where.OR = [
      { title: { contains: search, mode: "insensitive" } },
      { category: { contains: search, mode: "insensitive" } },
    ];
  }

  try {
    const transactions = await getPrisma().transaction.findMany({
      where,
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
    });
    return NextResponse.json(
      transactions.map((transaction) => ({ ...transaction, amount: transaction.amount.toString() })),
    );
  } catch (error) {
    console.error("Could not load transactions", error);
    return NextResponse.json({ error: "Could not load transactions. Check your database connection and try again." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const authorization = await authorizeApiRequest(request, "OWNER");
  if (!authorization.ok) return authorization.response;

  const body: unknown = await request.json().catch(() => null);
  const parsed = transactionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid transaction." }, { status: 400 });
  }

  try {
    const transaction = await getPrisma().transaction.create({
      data: {
        ...parsed.data,
        amount: new Prisma.Decimal(parsed.data.amount),
        date: new Date(`${parsed.data.date}T12:00:00.000Z`),
      },
    });
    return NextResponse.json({ ...transaction, amount: transaction.amount.toString() }, { status: 201 });
  } catch (error) {
    console.error("Could not create transaction", error);
    return NextResponse.json({ error: "Could not save this transaction. Please try again." }, { status: 500 });
  }
}
