import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@/generated/prisma/client";
import { authorizeApiRequest } from "@/lib/auth";
import { getPrisma } from "@/lib/prisma";
import { transactionSchema } from "@/lib/transaction-validation";

export const runtime = "nodejs";
type RouteContext = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, context: RouteContext) {
  const authorization = await authorizeApiRequest(request);
  if (!authorization.ok) return authorization.response;

  const { id } = await context.params;
  try {
    const transaction = await getPrisma().transaction.findUnique({ where: { id } });
    if (!transaction) return NextResponse.json({ error: "Transaction not found." }, { status: 404 });
    return NextResponse.json({ ...transaction, amount: transaction.amount.toString() });
  } catch (error) {
    console.error("Could not load transaction", error);
    return NextResponse.json({ error: "Could not load this transaction." }, { status: 500 });
  }
}

export async function PUT(request: NextRequest, context: RouteContext) {
  const authorization = await authorizeApiRequest(request, "OWNER");
  if (!authorization.ok) return authorization.response;

  const { id } = await context.params;
  const body: unknown = await request.json().catch(() => null);
  const parsed = transactionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid transaction." }, { status: 400 });
  }

  try {
    const transaction = await getPrisma().transaction.update({
      where: { id },
      data: {
        ...parsed.data,
        amount: new Prisma.Decimal(parsed.data.amount),
        date: new Date(`${parsed.data.date}T12:00:00.000Z`),
      },
    });
    return NextResponse.json({ ...transaction, amount: transaction.amount.toString() });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      return NextResponse.json({ error: "Transaction not found." }, { status: 404 });
    }
    console.error("Could not update transaction", error);
    return NextResponse.json({ error: "Could not update this transaction. Please try again." }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  const authorization = await authorizeApiRequest(request, "OWNER");
  if (!authorization.ok) return authorization.response;

  const { id } = await context.params;
  try {
    await getPrisma().transaction.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      return NextResponse.json({ error: "Transaction not found." }, { status: 404 });
    }
    console.error("Could not delete transaction", error);
    return NextResponse.json({ error: "Could not delete this transaction. Please try again." }, { status: 500 });
  }
}
