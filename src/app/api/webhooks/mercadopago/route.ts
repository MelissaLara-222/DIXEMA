import { NextResponse, type NextRequest } from "next/server";
import {
  InvalidWebhookSignatureError,
  WebhookSignatureValidator,
} from "mercadopago";
import prisma from "@/lib/prisma";
import {
  getMercadoPagoOrderClient,
  getMercadoPagoPaymentClient,
} from "@/lib/mercadopago";

type VerifiedPayment = {
  id: string;
  status: string | null;
  amount: number | null;
  externalReference: string | null;
};

function isMatchingPayment(payment: VerifiedPayment, orderNumber: string, total: number) {
  return (
    (!payment.externalReference || payment.externalReference === orderNumber) &&
    payment.amount !== null &&
    Math.round(payment.amount * 100) === Math.round(total * 100)
  );
}

async function updatePendingPaymentStatus(
  orderId: string,
  status: string,
) {
  await prisma.order.updateMany({
    where: { id: orderId, status: "PENDING" },
    data: { mpPaymentStatus: status },
  });
}

async function confirmPayment(orderId: string, paymentId: string) {
  await prisma.$transaction(async (transaction) => {
    const updated = await transaction.order.updateMany({
      where: { id: orderId, status: "PENDING" },
      data: {
        status: "PAYMENT_CONFIRMED",
        mpPaymentId: paymentId,
        mpPaymentStatus: "approved",
      },
    });
    if (updated.count === 0) return;

    const order = await transaction.order.findUniqueOrThrow({
      where: { id: orderId },
      select: { buyerId: true, orderNumber: true },
    });
    const items = await transaction.orderItem.findMany({
      where: { orderId },
      select: {
        productId: true,
        quantity: true,
        product: { select: { companyId: true } },
      },
    });

    for (const item of items) {
      const stockUpdate = await transaction.product.updateMany({
        where: {
          id: item.productId,
          stock: { gte: item.quantity },
        },
        data: { stock: { decrement: item.quantity } },
      });
      if (stockUpdate.count !== 1) {
        throw new Error(
          `Stock insuficiente para el producto ${item.productId} del pedido ${orderId}.`,
        );
      }
    }

    await transaction.cartItem.deleteMany({
      where: { cart: { userId: order.buyerId } },
    });

    const providerCompanyIds = [...new Set(items.map((item) => item.product.companyId))];
    if (providerCompanyIds.length === 0) return;

    const providers = await transaction.user.findMany({
      where: {
        companyId: { in: providerCompanyIds },
        role: "SELLER",
      },
      select: { id: true },
    });
    if (providers.length === 0) return;

    await transaction.notification.createMany({
      data: providers.map((provider) => ({
        userId: provider.id,
        title: "Nuevo pedido pagado",
        message: `El pedido ${order.orderNumber} fue pagado y está listo para procesarse.`,
        link: "/dashboard",
      })),
    });
  });
}

function getPaymentStatus(payments: VerifiedPayment[]) {
  if (
    payments.some(
      (payment) => payment.status === "pending" || payment.status === "in_process",
    )
  ) {
    return "pending";
  }
  if (
    payments.some(
      (payment) =>
        payment.status === "rejected" ||
        payment.status === "cancelled" ||
        payment.status === "canceled",
    )
  ) {
    return "rejected";
  }
  return "pending";
}

export async function POST(request: NextRequest) {
  const secret = process.env.MP_WEBHOOK_SECRET;
  const signature = request.headers.get("x-signature");
  const requestId = request.headers.get("x-request-id");
  const dataId = request.nextUrl.searchParams.get("data.id");

  if (!secret) {
    console.error("MP_WEBHOOK_SECRET no está configurado.");
    return NextResponse.json(
      { error: "Webhook no configurado." },
      { status: 500 },
    );
  }
  if (!dataId) {
    return NextResponse.json({ error: "Falta data.id." }, { status: 400 });
  }

  try {
    WebhookSignatureValidator.validate({
      xSignature: signature,
      xRequestId: requestId,
      dataId,
      secret,
      toleranceSeconds: 300,
    });
  } catch (error) {
    if (error instanceof InvalidWebhookSignatureError) {
      console.warn("Firma de webhook de Mercado Pago inválida:", error.reason);
      return NextResponse.json({ error: "Firma inválida." }, { status: 401 });
    }
    throw error;
  }

  try {
    const notificationType =
      request.nextUrl.searchParams.get("type") ??
      request.nextUrl.searchParams.get("topic");
    let payments: VerifiedPayment[] = [];
    let orderNumber: string | null = null;
    let totalAmount: number | null = null;
    let localOrderId: string | null = null;

    if (notificationType === "payment") {
      const payment = await getMercadoPagoPaymentClient().get({ id: dataId });
      orderNumber = payment.external_reference ?? null;
      if (!orderNumber) return NextResponse.json({ received: true });

      const order = await prisma.order.findUnique({
        where: { orderNumber },
        select: { id: true, totalAmount: true, mpOrderId: true },
      });
      if (!order) return NextResponse.json({ received: true });
      if (
        payment.order?.id !== undefined &&
        order.mpOrderId &&
        String(payment.order.id) !== order.mpOrderId
      ) {
        return NextResponse.json({ received: true });
      }

      localOrderId = order.id;
      totalAmount = order.totalAmount;
      payments = [
        {
          id: String(payment.id ?? dataId),
          status: payment.status ?? null,
          amount: payment.transaction_amount ?? null,
          externalReference: payment.external_reference ?? null,
        },
      ];
    } else if (notificationType === "order" || notificationType === "orders") {
      const remoteOrder = await getMercadoPagoOrderClient().get({ id: dataId });
      if (
        !remoteOrder.id ||
        remoteOrder.id !== dataId ||
        !remoteOrder.external_reference
      ) {
        return NextResponse.json({ received: true });
      }

      orderNumber = remoteOrder.external_reference;
      const order = await prisma.order.findUnique({
        where: { orderNumber },
        select: { id: true, totalAmount: true, mpOrderId: true },
      });
      if (!order) return NextResponse.json({ received: true });
      if (order.mpOrderId && order.mpOrderId !== remoteOrder.id) {
        return NextResponse.json({ received: true });
      }

      localOrderId = order.id;
      totalAmount = order.totalAmount;
      const transactions = remoteOrder.transactions?.payments ?? [];
      payments = await Promise.all(
        transactions.flatMap((transaction) =>
          transaction.id
            ? [
                getMercadoPagoPaymentClient()
                  .get({ id: transaction.id })
                  .then((payment) => ({
                    id: String(payment.id ?? transaction.id),
                    status: payment.status ?? transaction.status ?? null,
                    amount: payment.transaction_amount ?? null,
                    externalReference: payment.external_reference ?? null,
                  })),
              ]
            : [],
        ),
      );
    } else {
      return NextResponse.json({ received: true });
    }

    if (!localOrderId || !orderNumber || totalAmount === null) {
      return NextResponse.json({ received: true });
    }

    const validPayments = payments.filter((payment) =>
      isMatchingPayment(payment, orderNumber, totalAmount),
    );
    const approvedPayment = validPayments.find(
      (payment) => payment.status === "approved",
    );
    if (approvedPayment) {
      await confirmPayment(localOrderId, approvedPayment.id);
      return NextResponse.json({ received: true });
    }

    await updatePendingPaymentStatus(
      localOrderId,
      getPaymentStatus(validPayments),
    );
    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("Error procesando el webhook de Mercado Pago:", error);
    return NextResponse.json(
      { error: "No se pudo procesar la notificación." },
      { status: 500 },
    );
  }
}
