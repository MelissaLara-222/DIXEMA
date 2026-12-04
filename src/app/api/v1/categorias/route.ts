import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function GET() {
  try {
    const categories = await prisma.category.findMany({
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
      },
      orderBy: { name: "asc" },
    });

    return NextResponse.json({ categorias: categories }, { status: 200 });
  } catch (error) {
    console.error("Error en GET /api/v1/categorias:", error);
    return NextResponse.json(
      { error: "No se pudieron obtener las categorías." },
      { status: 500 },
    );
  }
}
