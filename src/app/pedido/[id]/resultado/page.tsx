import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { getSession } from "@/lib/session";
import prisma from "@/lib/prisma";
import { getPaymentMode } from "@/lib/payment-mode";
import DemoPaymentControls from "./demo-payment-controls";
import ResultRefresh from "./result-refresh";
import styles from "./resultado.module.css";

export default async function ResultadoPedidoPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const paymentMode = getPaymentMode();
  const session = await getSession();
  if (!session || session.role !== "BUYER") redirect("/login_usuario");

  const order = await prisma.order.findFirst({
    where: { id, buyerId: session.userId },
    select: {
      orderNumber: true,
      status: true,
      mpPaymentStatus: true,
    },
  });
  if (!order) notFound();

  const result =
    order.status === "PAYMENT_CONFIRMED" ||
    order.status === "PROCESSING" ||
    order.status === "SHIPPED" ||
    order.status === "DELIVERED"
      ? "approved"
      : order.status === "CANCELLED" ||
          order.mpPaymentStatus === "rejected" ||
          order.mpPaymentStatus === "cancelled" ||
          order.mpPaymentStatus === "canceled"
        ? "rejected"
        : "pending";

  const messages = {
    approved: {
      title: "Pago aprobado",
      description: `El pedido ${order.orderNumber} está confirmado.`,
    },
    pending: {
      title: "Pago pendiente",
      description:
        paymentMode === "demo"
          ? "El pedido sigue pendiente. Elige un resultado de demostración."
          : "Estamos esperando la confirmación de Mercado Pago. Esta página se actualizará automáticamente.",
    },
    rejected: {
      title: "Pago rechazado",
      description:
        paymentMode === "demo"
          ? "El pedido permanece pendiente; puedes simular otro resultado."
          : "Mercado Pago no aprobó el pago. Puedes volver a intentarlo desde tu carrito.",
    },
  } as const;
  const message = messages[result];

  return (
    <main className={styles.page}>
      <section className={styles.card} aria-live="polite">
        <span className={`${styles.icon} ${styles[result]}`} aria-hidden="true">
          {result === "approved" ? "✓" : result === "rejected" ? "×" : "…"}
        </span>
        <h1>{message.title}</h1>
        <p>{message.description}</p>
        {paymentMode === "demo" && (
          <p className={styles.demoNotice}>
            Modo demostración: no se realiza ningún cobro
          </p>
        )}
        {paymentMode === "demo" && order.status === "PENDING" && (
          <DemoPaymentControls orderId={id} />
        )}
        {paymentMode === "mercadopago" && result === "pending" && (
          <ResultRefresh />
        )}
        {result === "approved" && (
          <Link className={styles.receiptLink} href={`/pedido/${id}`}>
            Ver comprobante
          </Link>
        )}
        <a className={styles.link} href="/mis_pedidos">
          Volver a mis pedidos
        </a>
      </section>
    </main>
  );
}
