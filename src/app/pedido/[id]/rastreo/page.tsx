import { notFound, redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import prisma from "@/lib/prisma";
import RastreoClient from "./rastreo-client";

export const dynamic = "force-dynamic";

function formatDate(date: Date) {
  return new Intl.DateTimeFormat("es-MX", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export default async function RastreoPedidoPage({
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
      carrier: true,
      trackingNumber: true,
      createdAt: true,
      shippedAt: true,
    },
  });
  if (!order) notFound();

  return (
    <RastreoClient
      data={{
        orderId: id,
        orderNumber: order.orderNumber,
        status: order.status,
        carrier: order.carrier,
        trackingNumber: order.trackingNumber,
        createdAt: formatDate(order.createdAt),
        shippedAt: order.shippedAt ? formatDate(order.shippedAt) : null,
      }}
    />
  );
}
