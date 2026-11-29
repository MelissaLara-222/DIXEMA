"use server";

import { revalidatePath } from "next/cache";
import prisma from "@/lib/prisma";
import { getSession } from "@/lib/session";
import {
  getNotificationOrderId,
  getSafeNotificationPath,
  type NotificationRole,
} from "@/lib/notification-links";

type ActionResult =
  | { success: true }
  | { success: false; error: string };

function getNotificationsPath(role: NotificationRole) {
  return role === "BUYER" ? "/notificaciones" : "/notificacionesprovedor";
}

async function getUserIdForRole(role: NotificationRole) {
  if (role !== "BUYER" && role !== "SELLER") return null;

  const session = await getSession();
  if (!session || session.role !== role) return null;

  const user = await prisma.user.findFirst({
    where: { id: session.userId, role },
    select: { id: true },
  });
  return user?.id ?? null;
}

export async function marcarLeida(
  notificationId: string,
  role: NotificationRole,
): Promise<ActionResult & { link?: string | null }> {
  const userId = await getUserIdForRole(role);
  if (!userId) {
    return {
      success: false,
      error: "No tienes autorización para modificar estas notificaciones.",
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

    let link = getSafeNotificationPath(notification.link, role);
    const orderId =
      role === "BUYER" && link ? getNotificationOrderId(link) : null;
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
  revalidatePath(getNotificationsPath(role));
  return { success: true, link: result.link };
}

export async function marcarTodasLeidas(
  role: NotificationRole,
): Promise<ActionResult> {
  const userId = await getUserIdForRole(role);
  if (!userId) {
    return {
      success: false,
      error: "No tienes autorización para modificar estas notificaciones.",
    };
  }

  await prisma.notification.updateMany({
    where: { userId, isRead: false },
    data: { isRead: true },
  });
  revalidatePath(getNotificationsPath(role));
  return { success: true };
}

export async function eliminarNotificacion(
  notificationId: string,
  role: NotificationRole,
): Promise<ActionResult> {
  const userId = await getUserIdForRole(role);
  if (!userId) {
    return {
      success: false,
      error: "No tienes autorización para modificar estas notificaciones.",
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

  revalidatePath(getNotificationsPath(role));
  return { success: true };
}
