import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import prisma from "@/lib/prisma";
import Navbar from "@/componentes/Navbar";
import styles from "./mis_pedidos.module.css";

export const dynamic = "force-dynamic";

const statusLabels = {
  PENDING: "Pendiente de pago",
  PAYMENT_CONFIRMED: "Confirmado",
  PROCESSING: "En preparación",
  SHIPPED: "En camino",
  DELIVERED: "Entregado",
  CANCELLED: "Cancelado",
} as const;

function formatPrice(amount: number) {
  const formatted = new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);

  return `$${formatted} MXN`;
}

function formatDate(date: Date) {
  return new Intl.DateTimeFormat("es-MX", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export default async function MisPedidosPage() {
  const session = await getSession();
  if (!session || session.role !== "BUYER") redirect("/login_usuario");

  const orders = await prisma.order.findMany({
    where: { buyerId: session.userId },
    select: {
      id: true,
      orderNumber: true,
      createdAt: true,
      totalAmount: true,
      status: true,
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <main className={styles.page}>
      <Navbar />
      <header className={styles.header}>
        <Link
          href="/perfilusuario"
          className={styles.backLink}
          aria-label="Volver al perfil"
        >
          <span aria-hidden="true">←</span>
        </Link>
        <h1>Mis pedidos</h1>
      </header>

      <section className={styles.content}>
        {orders.length === 0 ? (
          <div className={`${styles.card} ${styles.emptyState}`}>
            <h2>Aún no tienes pedidos</h2>
            <p>Cuando realices una compra, podrás consultar aquí su estado.</p>
            <Link href="/categorias" className={styles.primaryButton}>
              Explorar categorías
            </Link>
          </div>
        ) : (
          <ul className={styles.orders}>
            {orders.map((order) => (
              <li className={styles.card} key={order.id}>
                <div className={styles.orderInfo}>
                  <h2>{order.orderNumber}</h2>
                  <p>{formatDate(order.createdAt)}</p>
                  <strong>{formatPrice(order.totalAmount)}</strong>
                </div>
                <span
                  className={`${styles.status} ${
                    styles[order.status.toLowerCase()]
                  }`}
                >
                  {statusLabels[order.status]}
                </span>
                <Link
                  href={`/pedido/${order.id}`}
                  className={styles.receiptLink}
                >
                  Ver comprobante
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
