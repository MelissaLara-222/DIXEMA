import { redirect } from "next/navigation";
import DashboardClient, {
  type DashboardProduct,
  type DashboardSalesOrder,
} from "./dashboard-client";
import prisma from "@/lib/prisma";
import { getSession } from "@/lib/session";

export const dynamic = "force-dynamic";

function formatPrice(amount: number) {
  const formatted = new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);

  return `$${formatted} MXN`;
}

function formatDate(date: Date) {
  return new Intl.DateTimeFormat("es-MX", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export default async function DashboardPage() {
  const session = await getSession();
  if (!session || session.role !== "SELLER") {
    redirect("/login_proveedor");
  }

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: {
      name: true,
      role: true,
      companyId: true,
      company: { select: { legalName: true } },
    },
  });

  if (!user || user.role !== "SELLER") {
    redirect("/login_proveedor");
  }

  const products: DashboardProduct[] = user.companyId
    ? await prisma.product.findMany({
        where: { companyId: user.companyId, isActive: true },
        select: {
          id: true,
          title: true,
          basePrice: true,
          stock: true,
          images: true,
          category: { select: { name: true } },
        },
        orderBy: { createdAt: "desc" },
      })
    : [];

  const salesOrders: DashboardSalesOrder[] = user.companyId
    ? (
        await prisma.order.findMany({
          where: {
            status: {
              in: ["PAYMENT_CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED"],
            },
            items: {
              some: { product: { companyId: user.companyId } },
            },
          },
          select: {
            id: true,
            orderNumber: true,
            status: true,
            createdAt: true,
            carrier: true,
            trackingNumber: true,
            buyer: { select: { name: true } },
            shippingAddress: {
              select: {
                street: true,
                numExt: true,
                numInt: true,
                neighborhood: true,
                city: true,
                state: true,
                zipCode: true,
                country: true,
              },
            },
            items: {
              where: { product: { companyId: user.companyId } },
              select: {
                id: true,
                quantity: true,
                unitPrice: true,
                product: { select: { title: true, images: true } },
              },
            },
          },
          orderBy: { createdAt: "desc" },
        })
      ).map((order) => {
        const address = order.shippingAddress;

        return {
          id: order.id,
          orderNumber: order.orderNumber,
          buyerName: order.buyer.name,
          date: formatDate(order.createdAt),
          total: formatPrice(
            order.items.reduce(
              (sum, item) => sum + item.unitPrice * item.quantity,
              0,
            ),
          ),
          status: order.status,
          carrier: order.carrier,
          trackingNumber: order.trackingNumber,
          shippingAddress: [
            `${address.street} ${address.numExt}${address.numInt ? `, Int. ${address.numInt}` : ""}`,
            address.neighborhood,
            `${address.city}, ${address.state}, C.P. ${address.zipCode}`,
            address.country,
          ].filter(Boolean),
          items: order.items.map((item) => ({
            id: item.id,
            title: item.product.title,
            image: item.product.images[0] ?? null,
            quantity: item.quantity,
            total: formatPrice(item.unitPrice * item.quantity),
          })),
        };
      })
    : [];

  return (
    <DashboardClient
      products={products}
      salesOrders={salesOrders}
      companyName={user.company?.legalName || user.name}
    />
  );
}
