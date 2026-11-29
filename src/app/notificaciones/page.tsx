import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import prisma from "@/lib/prisma";
import NotificacionesClient, {
  type NotificationView,
} from "./notificaciones-client";

export const dynamic = "force-dynamic";

export default async function NotificacionesPage() {
  const session = await getSession();
  if (!session || session.role !== "BUYER") redirect("/login_usuario");

  const notifications = await prisma.notification.findMany({
    where: { userId: session.userId },
    orderBy: { createdAt: "desc" },
    take: 100,
    select: {
      id: true,
      title: true,
      message: true,
      link: true,
      isRead: true,
      createdAt: true,
    },
  });

  const serializedNotifications: NotificationView[] = notifications.map(
    (notification) => ({
      ...notification,
      createdAt: notification.createdAt.toISOString(),
    }),
  );

  return (
    <NotificacionesClient initialNotifications={serializedNotifications} />
  );
}
