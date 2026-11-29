import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import prisma from "@/lib/prisma";
import Navbar from "@/componentes/Navbar";
import NotificacionesList, {
  type NotificationView,
} from "@/componentes/notificaciones/notificaciones-list";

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
    <>
      <Navbar />
      <NotificacionesList
        initialNotifications={serializedNotifications}
        role="BUYER"
        backHref="/iniciousuarios"
        description="Aquí encontrarás todas las actualizaciones de tus pedidos y mensajes."
        emptyDescription="Aquí aparecerán las actualizaciones de tus pedidos y mensajes."
      />
    </>
  );
}
