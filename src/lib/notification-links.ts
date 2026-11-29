export type NotificationCategory = "orders" | "messages" | "other";
export type NotificationRole = "BUYER" | "SELLER";

const knownRoutesByRole: Record<NotificationRole, Set<string>> = {
  BUYER: new Set([
    "/iniciousuarios",
    "/mis_pedidos",
    "/categorias",
    "/notificaciones",
  ]),
  SELLER: new Set([
    "/dashboard",
    "/gestion_producto",
    "/notificacionesprovedor",
    "/nuevo_producto",
    "/profile_proveedor",
  ]),
};

const orderRoutePattern =
  /^\/pedido\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})(?:\/(?:rastreo|resultado))?$/i;

export function getNotificationCategory(
  link: string | null,
  role: NotificationRole,
): NotificationCategory {
  if (
    link?.startsWith("/pedido") ||
    (role === "BUYER" && link?.startsWith("/mis_pedidos")) ||
    (role === "SELLER" && link?.startsWith("/dashboard"))
  ) {
    return "orders";
  }
  if (link?.startsWith("/chat")) return "messages";
  return "other";
}

export function getSafeNotificationPath(
  link: string | null,
  role: NotificationRole,
): string | null {
  if (
    !link ||
    !link.startsWith("/") ||
    link.startsWith("//") ||
    link.includes("\\")
  ) {
    return null;
  }

  const pathname = link.split(/[?#]/, 1)[0];
  if (knownRoutesByRole[role].has(pathname)) {
    return link;
  }
  if (role === "BUYER" && orderRoutePattern.test(pathname)) {
    return link;
  }

  return null;
}

export function getNotificationOrderId(link: string): string | null {
  const pathname = link.split(/[?#]/, 1)[0];
  return pathname.match(orderRoutePattern)?.[1] ?? null;
}
