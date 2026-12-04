import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function GET(request: Request) {
  const categoria = new URL(request.url).searchParams.get("categoria")?.trim();

  try {
    const products = await prisma.product.findMany({
      where: {
        isActive: true,
        stock: { gt: 0 },
        ...(categoria
          ? {
              category: {
                OR: [
                  { id: categoria },
                  { slug: categoria },
                  { name: categoria },
                ],
              },
            }
          : {}),
      },
      select: {
        id: true,
        title: true,
        description: true,
        basePrice: true,
        categoryId: true,
        companyId: true,
        images: true,
        medidas: true,
        colores: true,
        modelos: true,
        minOrderQty: true,
        slug: true,
        stock: true,
        category: {
          select: { id: true, name: true, slug: true },
        },
        company: {
          select: { id: true, legalName: true },
        },
        wholesaleTiers: {
          select: {
            id: true,
            minQuantity: true,
            maxQuantity: true,
            unitPrice: true,
          },
          orderBy: { minQuantity: "asc" },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ productos: products }, { status: 200 });
  } catch (error) {
    console.error("Error en GET /api/v1/productos:", error);
    return NextResponse.json(
      { error: "No se pudieron obtener los productos." },
      { status: 500 },
    );
  }
}
