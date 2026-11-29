import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import prisma from "@/lib/prisma";
import NotificacionesList, {
  type NotificationView,
} from "@/componentes/notificaciones/notificaciones-list";

export const dynamic = "force-dynamic";

export default async function NotificacionesProveedorPage() {
  const session = await getSession();
  if (!session || session.role !== "SELLER") redirect("/login_proveedor");

  const seller = await prisma.user.findFirst({
    where: { id: session.userId, role: "SELLER" },
    select: { id: true },
  });
  if (!seller) redirect("/login_proveedor");

  const notifications = await prisma.notification.findMany({
    where: { userId: seller.id },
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
    <NotificacionesList
      initialNotifications={serializedNotifications}
      role="SELLER"
      backHref="/dashboard"
      description="Aquí encontrarás tus nuevos pedidos y avisos de tu tienda."
      emptyDescription="Aquí aparecerán tus nuevos pedidos."
    />
  );
}
