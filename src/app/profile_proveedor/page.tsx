import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import prisma from "@/lib/prisma";
import ProfileProveedorClient, {
  type ProfileProveedorData,
} from "./profile_proveedor-client";

export const dynamic = "force-dynamic";

function formatPrice(amount: number) {
  return `$${new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount)} MXN`;
}

function formatDate(date: Date) {
  return new Intl.DateTimeFormat("es-MX", {
    timeZone: "America/Mexico_City",
    day: "2-digit",
    month: "short",
    year: "numeric",
  })
    .format(date)
    .replace(/\./g, "");
}

export default async function ProfileProveedorPage() {
  const session = await getSession();
  if (!session || session.role !== "SELLER") redirect("/login_proveedor");

  const user = await prisma.user.findFirst({
    where: { id: session.userId, role: "SELLER" },
    select: {
      name: true,
      email: true,
      phone: true,
      companyId: true,
      company: {
        select: {
          legalName: true,
          rfc: true,
          description: true,
          website: true,
          logoUrl: true,
          isVerified: true,
        },
      },
    },
  });
  if (!user) redirect("/login_proveedor");

  const [orderRows, productRows] = user.companyId
    ? await Promise.all([
        prisma.order.findMany({
          where: {
            status: { in: ["PAYMENT_CONFIRMED", "PROCESSING"] },
            items: { some: { product: { companyId: user.companyId } } },
          },
          orderBy: { createdAt: "desc" },
          take: 3,
          select: {
            id: true,
            orderNumber: true,
            status: true,
            createdAt: true,
            items: {
              where: { product: { companyId: user.companyId } },
              select: { quantity: true, unitPrice: true },
            },
          },
        }),
        prisma.product.findMany({
          where: { companyId: user.companyId, isActive: true },
          orderBy: { createdAt: "desc" },
          take: 3,
          select: {
            id: true,
            title: true,
            images: true,
            basePrice: true,
            stock: true,
          },
        }),
      ])
    : [[], []];

  const data: ProfileProveedorData = {
    user: {
      name: user.name,
      email: user.email,
      phone: user.phone ?? "",
    },
    company: user.company
      ? {
          legalName: user.company.legalName,
          rfc: user.company.rfc ?? "",
          description: user.company.description ?? "",
          website: user.company.website ?? "",
          logoUrl: user.company.logoUrl ?? "",
          isVerified: user.company.isVerified,
        }
      : null,
    orders: orderRows.map((order) => ({
      id: order.id,
      orderNumber: order.orderNumber,
      status:
        order.status === "PROCESSING" ? "PROCESSING" : "PAYMENT_CONFIRMED",
      date: formatDate(order.createdAt),
      total: formatPrice(
        order.items.reduce(
          (sum, item) => sum + item.unitPrice * item.quantity,
          0,
        ),
      ),
    })),
    products: productRows.map((product) => ({
      id: product.id,
      title: product.title,
      image: product.images[0] || null,
      price: formatPrice(product.basePrice),
      stock: product.stock,
    })),
  };

  return <ProfileProveedorClient initialData={data} />;
}
