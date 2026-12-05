import { NextRequest, NextResponse } from "next/server";
import { authorizeApiRequest } from "@/lib/auth";
import { getPrisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const authorization = await authorizeApiRequest(request, "OWNER");
  if (!authorization.ok) return authorization.response;

  try {
    const users = await getPrisma().user.findMany({
      select: { id: true, email: true, role: true, createdAt: true },
      orderBy: { createdAt: "asc" },
    });
    return NextResponse.json(users);
  } catch (error) {
    console.error("Could not load users", error);
    return NextResponse.json({ error: "Could not load users. Please try again." }, { status: 500 });
  }
}
