export type NotificationCategory = "orders" | "messages" | "other";

const knownBuyerRoutes = new Set([
  "/iniciousuarios",
  "/mis_pedidos",
  "/categorias",
  "/notificaciones",
]);

const orderRoutePattern =
  /^\/pedido\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})(?:\/(?:rastreo|resultado))?$/i;

export function getNotificationCategory(
  link: string | null,
): NotificationCategory {
  if (link?.startsWith("/pedido") || link?.startsWith("/mis_pedidos")) {
    return "orders";
  }
  if (link?.startsWith("/chat")) return "messages";
  return "other";
}

export function getSafeBuyerNotificationPath(
  link: string | null,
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
  if (knownBuyerRoutes.has(pathname) || orderRoutePattern.test(pathname)) {
    return link;
  }

  return null;
}

export function getNotificationOrderId(link: string): string | null {
  const pathname = link.split(/[?#]/, 1)[0];
  return pathname.match(orderRoutePattern)?.[1] ?? null;
}
