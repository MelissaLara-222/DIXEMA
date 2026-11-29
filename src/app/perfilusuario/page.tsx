import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import prisma from "@/lib/prisma";
import Navbar from "@/componentes/Navbar";
import PerfilUsuarioClient, {
  type PerfilUsuarioData,
} from "./perfilusuario-client";

export const dynamic = "force-dynamic";

function formatPrice(amount: number) {
  return `$${new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount)} MXN`;
}

function formatOrderDate(date: Date) {
  return new Intl.DateTimeFormat("es-MX", {
    timeZone: "America/Mexico_City",
    day: "2-digit",
    month: "short",
    year: "numeric",
  })
    .format(date)
    .replace(/\./g, "");
}

export default async function PerfilUsuarioPage() {
  const session = await getSession();
  if (!session || session.role !== "BUYER") redirect("/login_usuario");

  const [user, orders, addresses, recommendedProducts] = await Promise.all([
    prisma.user.findFirst({
      where: { id: session.userId, role: "BUYER" },
      select: { id: true, name: true, email: true, phone: true },
    }),
    prisma.order.findMany({
      where: { buyerId: session.userId },
      orderBy: { createdAt: "desc" },
      take: 3,
      select: {
        id: true,
        orderNumber: true,
        status: true,
        totalAmount: true,
        createdAt: true,
      },
    }),
    prisma.address.findMany({
      where: { userId: session.userId, isActive: true },
      orderBy: [{ isDefault: "desc" }, { street: "asc" }],
      select: {
        id: true,
        street: true,
        numExt: true,
        numInt: true,
        neighborhood: true,
        city: true,
        state: true,
        zipCode: true,
      },
    }),
    prisma.product.findMany({
      where: { isActive: true, stock: { gt: 0 } },
      orderBy: { createdAt: "desc" },
      take: 3,
      select: {
        id: true,
        title: true,
        basePrice: true,
        images: true,
        company: { select: { legalName: true } },
      },
    }),
  ]);

  if (!user) redirect("/login_usuario");

  const data: PerfilUsuarioData = {
    user: {
      name: user.name,
      email: user.email,
      phone: user.phone ?? "",
    },
    orders: orders.map((order) => ({
      id: order.id,
      orderNumber: order.orderNumber,
      status: order.status,
      total: formatPrice(order.totalAmount),
      date: formatOrderDate(order.createdAt),
    })),
    addresses,
    recommendedProducts: recommendedProducts.map((product) => ({
      id: product.id,
      title: product.title,
      image: product.images[0] || null,
      companyName: product.company.legalName,
      price: formatPrice(product.basePrice),
    })),
  };

  return (
    <>
      <Navbar />
      <PerfilUsuarioClient initialData={data} />
    </>
  );
}
