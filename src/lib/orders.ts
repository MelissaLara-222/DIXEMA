import "server-only";

import prisma from "@/lib/prisma";

type ConfirmOrderOptions = {
  mpPaymentId?: string;
  mpPaymentStatus?: string;
  paymentMethod?: string;
};

export async function confirmarPedido(
  orderId: string,
  options: ConfirmOrderOptions = {},
) {
  return prisma.$transaction(async (transaction) => {
    const updated = await transaction.order.updateMany({
      where: { id: orderId, status: "PENDING" },
      data: {
        status: "PAYMENT_CONFIRMED",
        ...options,
      },
    });
    if (updated.count === 0) return false;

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

    const providerCompanyIds = [
      ...new Set(items.map((item) => item.product.companyId)),
    ];
    if (providerCompanyIds.length === 0) return true;

    const providers = await transaction.user.findMany({
      where: {
        companyId: { in: providerCompanyIds },
        role: "SELLER",
      },
      select: { id: true },
    });
    if (providers.length === 0) return true;

    await transaction.notification.createMany({
      data: providers.map((provider) => ({
        userId: provider.id,
        title: "Nuevo pedido pagado",
        message: `El pedido ${order.orderNumber} fue pagado y está listo para procesarse.`,
        link: "/dashboard",
      })),
    });
    return true;
  });
}
