import { redirect } from "next/navigation";
import DashboardClient, {
  type DashboardProduct,
  type DashboardRecentActivity,
  type DashboardSalesOrder,
} from "./dashboard-client";
import prisma from "@/lib/prisma";
import { getSession } from "@/lib/session";

export const dynamic = "force-dynamic";

const salesStatuses = [
  "PAYMENT_CONFIRMED",
  "PROCESSING",
  "SHIPPED",
  "DELIVERED",
] as const;

function formatPrice(amount: number) {
  const formatted = new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);

  return `$${formatted} MXN`;
}

function formatMonthlySales(amount: number) {
  return `$${new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount)}`;
}

function formatDate(date: Date) {
  return new Intl.DateTimeFormat("es-MX", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function formatElapsed(date: Date, now: Date) {
  const elapsedMinutes = Math.floor(
    Math.max(0, now.getTime() - date.getTime()) / 60_000,
  );
  if (elapsedMinutes < 60) return `${Math.max(1, elapsedMinutes)}m`;

  const elapsedHours = Math.floor(elapsedMinutes / 60);
  if (elapsedHours < 24) return `${elapsedHours}h`;

  return `${Math.floor(elapsedHours / 24)}d`;
}

export default async function DashboardPage() {
  const session = await getSession();
  if (!session) redirect("/login_usuario");
  if (session.role !== "SELLER") redirect("/login_proveedor");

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

  const companyId = user.companyId;
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const nextMonthStart = new Date(now.getFullYear(), now.getMonth() + 1, 1);

  let products: DashboardProduct[] = [];
  let salesOrders: DashboardSalesOrder[] = [];
  let monthlySales = 0;
  let newOrderCount = 0;
  let customerCount = 0;
  let criticalStockCount = 0;
  let recentActivity: DashboardRecentActivity[] = [];

  if (companyId) {
    const [
      productRows,
      orderRows,
      monthlySalesRows,
      newOrders,
      buyerGroups,
      criticalProducts,
      recentOrderRows,
    ] = await Promise.all([
      prisma.product.findMany({
        where: { companyId, isActive: true },
        select: {
          id: true,
          title: true,
          basePrice: true,
          stock: true,
          images: true,
          category: { select: { name: true } },
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.order.findMany({
        where: {
          status: { in: [...salesStatuses] },
          items: { some: { product: { companyId } } },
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
            where: { product: { companyId } },
            select: {
              id: true,
              quantity: true,
              unitPrice: true,
              product: { select: { title: true, images: true } },
            },
          },
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.$queryRaw<{ total: number }[]>`
        SELECT COALESCE(SUM(item."unitPrice" * item.quantity), 0)::double precision AS total
        FROM "OrderItem" AS item
        INNER JOIN "Order" AS purchase ON purchase.id = item."orderId"
        INNER JOIN "Product" AS product ON product.id = item."productId"
        WHERE product."companyId" = ${companyId}
          AND purchase.status::text IN (
            'PAYMENT_CONFIRMED',
            'PROCESSING',
            'SHIPPED',
            'DELIVERED'
          )
          AND purchase."createdAt" >= ${monthStart}
          AND purchase."createdAt" < ${nextMonthStart}
      `,
      prisma.order.count({
        where: {
          status: "PAYMENT_CONFIRMED",
          items: { some: { product: { companyId } } },
        },
      }),
      prisma.order.groupBy({
        by: ["buyerId"],
        where: {
          status: { in: [...salesStatuses] },
          items: { some: { product: { companyId } } },
        },
      }),
      prisma.product.count({
        where: { companyId, isActive: true, stock: { lt: 5 } },
      }),
      prisma.order.findMany({
        where: { items: { some: { product: { companyId } } } },
        select: {
          id: true,
          orderNumber: true,
          createdAt: true,
          buyer: { select: { name: true } },
          items: {
            where: { product: { companyId } },
            select: { product: { select: { title: true } } },
          },
        },
        orderBy: { createdAt: "desc" },
        take: 5,
      }),
    ]);

    products = productRows.map((product) => ({
      id: product.id,
      title: product.title,
      price: formatPrice(product.basePrice),
      stock: product.stock,
      image: product.images[0] || "/img/image 52.png",
      category: product.category,
    }));

    salesOrders = orderRows.map((order) => {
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
    });

    monthlySales = monthlySalesRows[0]?.total ?? 0;
    newOrderCount = newOrders;
    customerCount = buyerGroups.length;
    criticalStockCount = criticalProducts;
    recentActivity = recentOrderRows.map((order) => ({
      id: order.id,
      orderNumber: order.orderNumber,
      buyerName: order.buyer.name,
      elapsed: formatElapsed(order.createdAt, now),
      items: order.items.map((item) => item.product.title),
    }));
  }

  return (
    <DashboardClient
      products={products}
      salesOrders={salesOrders}
      companyName={user.company?.legalName || user.name}
      hasCompany={Boolean(companyId)}
      monthlySales={formatMonthlySales(monthlySales)}
      newOrderCount={newOrderCount}
      customerCount={customerCount}
      criticalStockCount={criticalStockCount}
      recentActivity={recentActivity}
    />
  );
}
