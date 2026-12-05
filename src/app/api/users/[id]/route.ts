import { NextRequest, NextResponse } from "next/server";
import { authorizeApiRequest } from "@/lib/auth";
import { roleSchema } from "@/lib/auth-validation";
import { getPrisma } from "@/lib/prisma";

export const runtime = "nodejs";
type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, context: RouteContext) {
  const authorization = await authorizeApiRequest(request, "OWNER");
  if (!authorization.ok) return authorization.response;

  const { id } = await context.params;
  if (id === authorization.user.id) {
    return NextResponse.json({ error: "You cannot change your own role." }, { status: 403 });
  }

  const body: unknown = await request.json().catch(() => null);
  const parsed = roleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Choose OWNER or GUEST." }, { status: 400 });
  }

  try {
    const user = await getPrisma().user.update({
      where: { id },
      data: { role: parsed.data.role },
      select: { id: true, email: true, role: true, createdAt: true },
    });
    return NextResponse.json(user);
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "P2025") {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }
    console.error("Could not update user role", error);
    return NextResponse.json({ error: "Could not update this user's role." }, { status: 500 });
  }
}
