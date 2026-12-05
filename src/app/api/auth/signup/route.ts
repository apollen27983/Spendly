import { Prisma } from "@/generated/prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { createSession, hashPassword, isSameOriginRequest } from "@/lib/auth";
import { credentialsSchema } from "@/lib/auth-validation";
import { getPrisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }

  const body: unknown = await request.json().catch(() => null);
  const parsed = credentialsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid credentials." }, { status: 400 });
  }

  try {
    const passwordHash = await hashPassword(parsed.data.password);
    const { email } = parsed.data;
    const user = await getPrisma().user.create({
      data: { email, passwordHash, role: "GUEST" },
      select: { id: true, email: true, role: true },
    });

    await createSession(user.id);
    return NextResponse.json(user, { status: 201 });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2002") {
        return NextResponse.json({ error: "An account with that email already exists." }, { status: 409 });
      }
    }
    console.error("Could not create account", error);
    return NextResponse.json({ error: "Could not create your account. Please try again." }, { status: 500 });
  }
}
