import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user || user.role !== "CYBER_AGENT") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") ?? "").trim();

  if (q.length < 2) {
    return NextResponse.json({ users: [] });
  }

  const results = await prisma.user.findMany({
    where: {
      isActive: true,
      id: { not: user.id },
      OR: [
        { name: { contains: q, mode: "insensitive" } },
        { phone: { contains: q, mode: "insensitive" } },
        { district: { contains: q, mode: "insensitive" } },
        { villageTown: { contains: q, mode: "insensitive" } },
      ],
    },
    select: {
      id: true,
      name: true,
      phone: true,
      district: true,
      taluka: true,
      villageTown: true,
      role: true,
    },
    take: 15,
    orderBy: { name: "asc" },
  });

  return NextResponse.json({ users: results });
}
