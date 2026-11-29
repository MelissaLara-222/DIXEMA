import { notFound, redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import prisma from "@/lib/prisma";
import { getPaymentMode } from "@/lib/payment-mode";
import ComprobanteClient, { type ComprobanteData } from "./comprobante-client";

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
    dateStyle: "long",
    timeStyle: "short",
  }).format(date);
}

function formatPaymentMethod(paymentMethod: string | null) {
  if (!paymentMethod) return "No especificado";
  if (paymentMethod === "MERCADO_PAGO") return "Mercado Pago";
  return paymentMethod;
}

export default async function ComprobantePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await getSession();
  if (!session || session.role !== "BUYER") redirect("/login_usuario");

  const order = await prisma.order.findFirst({
    where: { id, buyerId: session.userId },
    select: {
      orderNumber: true,
      status: true,
      createdAt: true,
      paymentMethod: true,
      subtotal: true,
      shippingCost: true,
      taxAmount: true,
      totalAmount: true,
      requiresInvoice: true,
      rfc: true,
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
        select: {
          id: true,
          quantity: true,
          unitPrice: true,
          product: { select: { title: true, images: true } },
        },
      },
    },
  });
  if (!order) notFound();

  const isPaid = [
    "PAYMENT_CONFIRMED",
    "PROCESSING",
    "SHIPPED",
    "DELIVERED",
  ].includes(order.status);
  const address = order.shippingAddress;
  const shippingAddress = [
    `${address.street} ${address.numExt}${address.numInt ? `, Int. ${address.numInt}` : ""}`,
    address.neighborhood,
    `${address.city}, ${address.state}, C.P. ${address.zipCode}`,
    address.country,
  ].filter(Boolean);

  const data: ComprobanteData = {
    orderId: id,
    orderNumber: order.orderNumber,
    status: order.status,
    date: formatDate(order.createdAt),
    paymentMethod: formatPaymentMethod(order.paymentMethod),
    isDemoPayment:
      getPaymentMode() === "demo" && order.status !== "CANCELLED",
    itemsCount: order.items.reduce((total, item) => total + item.quantity, 0),
    subtotal: formatPrice(order.subtotal),
    shippingCost: formatPrice(order.shippingCost),
    taxAmount: formatPrice(order.taxAmount),
    totalAmount: formatPrice(order.totalAmount),
    totalLabel: isPaid
      ? "Total pagado"
      : order.status === "PENDING"
        ? "Total pendiente"
        : "Total del pedido",
    requiresInvoice: order.requiresInvoice,
    rfc: order.rfc,
    items: order.items.map((item) => ({
      id: item.id,
      title: item.product.title,
      image: item.product.images[0] ?? "/img/image 52.png",
      quantity: item.quantity,
      unitPrice: formatPrice(item.unitPrice),
      subtotal: formatPrice(item.unitPrice * item.quantity),
    })),
    shippingAddress:
      shippingAddress.length > 0 ? shippingAddress : ["No disponible"],
  };

  return <ComprobanteClient data={data} />;
}
