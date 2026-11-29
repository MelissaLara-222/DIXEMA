"use server";

import { revalidatePath } from "next/cache";
import prisma from "@/lib/prisma";
import { getSession } from "@/lib/session";
import {
  getNotificationOrderId,
  getSafeBuyerNotificationPath,
} from "@/lib/notification-links";

type ActionResult =
  | { success: true }
  | { success: false; error: string };

async function getBuyerId() {
  const session = await getSession();
  if (!session || session.role !== "BUYER") return null;

  const user = await prisma.user.findFirst({
    where: { id: session.userId, role: "BUYER" },
    select: { id: true },
  });
  return user?.id ?? null;
}

export async function marcarLeida(
  notificationId: string,
): Promise<ActionResult & { link?: string | null }> {
  const userId = await getBuyerId();
  if (!userId) {
    return {
      success: false,
      error: "Inicia sesión con una cuenta de comprador.",
    };
  }
  if (typeof notificationId !== "string" || !notificationId.trim()) {
    return { success: false, error: "La notificación seleccionada no es válida." };
  }

  const result = await prisma.$transaction(async (transaction) => {
    const notification = await transaction.notification.findFirst({
      where: { id: notificationId, userId },
      select: { id: true, link: true },
    });
    if (!notification) {
      return {
        success: false as const,
        error: "La notificación ya no está disponible.",
      };
    }

    const updated = await transaction.notification.updateMany({
      where: { id: notification.id, userId },
      data: { isRead: true },
    });
    if (updated.count !== 1) {
      return {
        success: false as const,
        error: "No se pudo actualizar la notificación.",
      };
    }

    let link = getSafeBuyerNotificationPath(notification.link);
    const orderId = link ? getNotificationOrderId(link) : null;
    if (orderId) {
      const order = await transaction.order.findFirst({
        where: { id: orderId, buyerId: userId },
        select: { id: true },
      });
      if (!order) link = null;
    }

    return { success: true as const, link };
  });

  if (!result.success) return result;
  revalidatePath("/notificaciones");
  return { success: true, link: result.link };
}

export async function marcarTodasLeidas(): Promise<ActionResult> {
  const userId = await getBuyerId();
  if (!userId) {
    return {
      success: false,
      error: "Inicia sesión con una cuenta de comprador.",
    };
  }

  await prisma.notification.updateMany({
    where: { userId, isRead: false },
    data: { isRead: true },
  });
  revalidatePath("/notificaciones");
  return { success: true };
}

export async function eliminarNotificacion(
  notificationId: string,
): Promise<ActionResult> {
  const userId = await getBuyerId();
  if (!userId) {
    return {
      success: false,
      error: "Inicia sesión con una cuenta de comprador.",
    };
  }
  if (typeof notificationId !== "string" || !notificationId.trim()) {
    return { success: false, error: "La notificación seleccionada no es válida." };
  }

  const deleted = await prisma.notification.deleteMany({
    where: { id: notificationId, userId },
  });
  if (deleted.count !== 1) {
    return {
      success: false,
      error: "La notificación ya no está disponible.",
    };
  }

  revalidatePath("/notificaciones");
  return { success: true };
}
