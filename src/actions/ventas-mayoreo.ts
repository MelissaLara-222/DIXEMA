"use server";

import { revalidatePath } from "next/cache";
import prisma from "@/lib/prisma";
import { getSession } from "@/lib/session";

type SupplierProgressStatus =
  | "PAYMENT_CONFIRMED"
  | "PROCESSING"
  | "SHIPPED";

type SupplierNextStatus = "PROCESSING" | "SHIPPED" | "DELIVERED";

type AdvanceOrderResult =
  | { success: true }
  | { success: false; error: string };

function isSupplierProgressStatus(
  status: string,
): status is SupplierProgressStatus {
  return (
    status === "PAYMENT_CONFIRMED" ||
    status === "PROCESSING" ||
    status === "SHIPPED"
  );
}

function nextStatusFor(status: SupplierProgressStatus): SupplierNextStatus {
  if (status === "PAYMENT_CONFIRMED") return "PROCESSING";
  if (status === "PROCESSING") return "SHIPPED";
  return "DELIVERED";
}

export async function advanceSupplierOrder(
  orderId: string,
  expectedStatus: string,
  carrierInput?: string,
  trackingNumberInput?: string,
): Promise<AdvanceOrderResult> {
  const session = await getSession();
  if (!session || session.role !== "SELLER") {
    return {
      success: false,
      error: "Debes iniciar sesión como proveedor.",
    };
  }

  if (typeof orderId !== "string" || !orderId.trim()) {
    return { success: false, error: "El pedido indicado no es válido." };
  }
  if (!isSupplierProgressStatus(expectedStatus)) {
    return { success: false, error: "El estado del pedido no permite avanzar." };
  }

  const nextStatus = nextStatusFor(expectedStatus);
  let carrier = "";
  let trackingNumber = "";

  if (nextStatus === "SHIPPED") {
    if (typeof carrierInput !== "string") {
      return { success: false, error: "Indica la paquetería." };
    }
    carrier = carrierInput.trim();
    if (!carrier || carrier.length > 60) {
      return {
        success: false,
        error: "La paquetería es obligatoria y no debe exceder 60 caracteres.",
      };
    }

    if (
      typeof trackingNumberInput !== "string" ||
      !trackingNumberInput ||
      trackingNumberInput.length > 60 ||
      trackingNumberInput !== trackingNumberInput.trim()
    ) {
      return {
        success: false,
        error:
          "El número de guía es obligatorio, debe tener máximo 60 caracteres y no llevar espacios al inicio o al final.",
      };
    }
    trackingNumber = trackingNumberInput;
  }

  try {
    const seller = await prisma.user.findUnique({
      where: { id: session.userId },
      select: { role: true, companyId: true },
    });
    if (seller?.role !== "SELLER" || !seller.companyId) {
      return {
        success: false,
        error: "No se encontró la empresa de este proveedor.",
      };
    }
    const companyId = seller.companyId;

    const result = await prisma.$transaction(async (transaction) => {
      const order = await transaction.order.findFirst({
        where: {
          id: orderId,
          items: {
            some: { product: { companyId } },
          },
        },
        select: {
          orderNumber: true,
          buyerId: true,
          status: true,
        },
      });

      if (!order) {
        return {
          success: false as const,
          error: "No tienes permiso para modificar este pedido.",
        };
      }

      if (order.status !== expectedStatus) {
        return {
          success: false as const,
          error:
            "El estado del pedido cambió desde que cargaste la pantalla. Actualiza la página e inténtalo de nuevo.",
        };
      }

      const updateResult = await transaction.order.updateMany({
        where: { id: orderId, status: expectedStatus },
        data:
          nextStatus === "SHIPPED"
            ? {
                status: nextStatus,
                carrier,
                trackingNumber,
                shippedAt: new Date(),
              }
            : { status: nextStatus },
      });

      if (updateResult.count === 0) {
        return {
          success: false as const,
          error:
            "El pedido ya cambió. Actualiza la página para ver su estado actual.",
        };
      }

      const notificationContent: Record<
        SupplierNextStatus,
        { title: string; message: string }
      > = {
        PROCESSING: {
          title: "Tu pedido está en preparación",
          message: `El pedido ${order.orderNumber} está siendo preparado.`,
        },
        SHIPPED: {
          title: "Tu pedido fue enviado",
          message: `El pedido ${order.orderNumber} fue enviado por ${carrier}. Número de guía: ${trackingNumber}.`,
        },
        DELIVERED: {
          title: "Tu pedido fue marcado como entregado",
          message: `El pedido ${order.orderNumber} fue marcado como entregado.`,
        },
      };
      const notification = notificationContent[nextStatus];

      await transaction.notification.create({
        data: {
          userId: order.buyerId,
          title: notification.title,
          message: notification.message,
          link: `/pedido/${orderId}/rastreo`,
        },
      });

      return { success: true as const };
    });

    if (result.success) {
      revalidatePath("/dashboard");
      revalidatePath(`/pedido/${orderId}`);
      revalidatePath(`/pedido/${orderId}/rastreo`);
    }

    return result;
  } catch (error) {
    console.error("Error al actualizar un pedido de mayoreo:", error);
    return {
      success: false,
      error: "No se pudo actualizar el pedido. Inténtalo de nuevo.",
    };
  }
}
