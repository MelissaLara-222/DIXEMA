import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, CheckCircle, Clock, XCircle } from "lucide-react";
import { getSession } from "@/lib/session";
import prisma from "@/lib/prisma";
import { getPaymentMode } from "@/lib/payment-mode";
import Navbar from "@/componentes/Navbar";
import DemoPaymentControls from "./demo-payment-controls";
import ResultRefresh from "./result-refresh";
import styles from "./resultado.module.css";

export const dynamic = "force-dynamic";

function formatPrice(amount: number) {
  const formatted = new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);

  return `$${formatted} MXN`;
}

function formatTransactionDate(date: Date) {
  const parts = new Intl.DateTimeFormat("es-MX", {
    timeZone: "America/Mexico_City",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const value = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? "";

  return `${value("day")} ${value("month").replace(".", "")} ${value("year")}, ${value("hour")}:${value("minute")}`;
}

export default async function ResultadoPedidoPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await getSession();
  if (!session || session.role !== "BUYER") redirect("/login_usuario");
  const paymentMode = getPaymentMode();

  const order = await prisma.order.findFirst({
    where: { id, buyerId: session.userId },
    select: {
      orderNumber: true,
      status: true,
      mpPaymentStatus: true,
      totalAmount: true,
      subtotal: true,
      shippingCost: true,
      taxAmount: true,
      paymentMethod: true,
      createdAt: true,
      requiresInvoice: true,
      rfc: true,
      shippingAddress: {
        select: {
          street: true,
          numExt: true,
          numInt: true,
          neighborhood: true,
          city: true,
          state: true,
          zipCode: true,
          country: true,
        },
      },
      items: {
        select: {
          id: true,
          quantity: true,
          unitPrice: true,
          product: { select: { title: true, images: true } },
        },
      },
    },
  });
  if (!order) notFound();

  // Keep the existing payment-result rules: confirmed orders take precedence.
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

  const statusContent = {
    approved: {
      title: "Pago aprobado",
      description: "Gracias por tu compra.",
      icon: CheckCircle,
    },
    pending: {
      title: "Pago pendiente",
      description: "Estamos esperando la confirmación del pago.",
      icon: Clock,
    },
    rejected: {
      title: "Pago rechazado",
      description: "No se realizó ningún cargo.",
      icon: XCircle,
    },
  } as const;
  const currentStatus = statusContent[result];
  const StatusIcon = currentStatus.icon;
  const paymentMethod =
    order.paymentMethod === "MERCADO_PAGO"
      ? "Mercado Pago"
      : order.paymentMethod || "No especificado";
  const shippingAddress = order.shippingAddress;

  return (
    <main className={styles.page}>
      <Navbar />
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <Link className={styles.backLink} href="/mis_pedidos">
            <ArrowLeft size={18} aria-hidden="true" />
            Volver a mis pedidos
          </Link>
          <h1>Resultado del pago</h1>
        </div>
      </header>

      {paymentMode === "demo" && order.status !== "CANCELLED" && (
        <p className={styles.demoPill}>
          Modo demostración · no se realiza ningún cobro
        </p>
      )}

      <div className={styles.layout}>
        <div className={styles.leftColumn}>
          <section className={styles.statusCard} aria-live="polite">
            <StatusIcon
              className={`${styles.statusIcon} ${styles[result]}`}
              size={48}
              strokeWidth={2}
              aria-hidden="true"
            />
            <h2 className={styles.statusTitle}>{currentStatus.title}</h2>
            <p className={styles.statusDescription}>
              {currentStatus.description}
            </p>

            <div className={styles.transactionSummary}>
              <p className={styles.totalLabel}>Monto total</p>
              <p className={styles.totalAmount}>
                {formatPrice(order.totalAmount)}
              </p>
              <dl className={styles.transactionDetails}>
                <div>
                  <dt>Folio del pedido</dt>
                  <dd>{order.orderNumber}</dd>
                </div>
                <div>
                  <dt>Método de pago</dt>
                  <dd>
                    <span>{paymentMethod}</span>
                    {paymentMode === "demo" && order.status !== "CANCELLED" && (
                      <span className={styles.paymentDemoBadge}>
                        Pago de demostración
                      </span>
                    )}
                  </dd>
                </div>
                <div>
                  <dt>Fecha y hora</dt>
                  <dd>{formatTransactionDate(order.createdAt)}</dd>
                </div>
              </dl>
            </div>

            <div className={styles.actions}>
              {result === "approved" && (
                <>
                  <Link
                    className={`${styles.primaryButton} ${styles.approvedButton}`}
                    href={`/pedido/${id}`}
                  >
                    Ver comprobante
                  </Link>
                  <Link
                    className={styles.secondaryButton}
                    href={`/pedido/${id}/rastreo`}
                  >
                    Ir a rastrear pedido
                  </Link>
                </>
              )}
              {result === "pending" && (
                <Link
                  className={`${styles.primaryButton} ${styles.orangeButton}`}
                  href="/carrito"
                >
                  Continuar con el pago
                </Link>
              )}
              {result === "rejected" && (
                <Link
                  className={`${styles.primaryButton} ${styles.orangeButton}`}
                  href="/carrito"
                >
                  Reintentar pago
                </Link>
              )}
            </div>
          </section>

          {paymentMode === "demo" && order.status === "PENDING" && (
            <DemoPaymentControls orderId={id} />
          )}
          {paymentMode === "mercadopago" && result === "pending" && (
            <ResultRefresh />
          )}
        </div>

        <section className={styles.breakdownCard}>
          <h2>Resumen de la compra</h2>
          <ul className={styles.items}>
            {order.items.map((item) => (
              <li className={styles.item} key={item.id}>
                <img
                  src={item.product.images[0] || "/img/image 52.png"}
                  alt=""
                />
                <div className={styles.itemInfo}>
                  <strong>{item.product.title}</strong>
                  <span>
                    {item.quantity} × {formatPrice(item.unitPrice)}
                  </span>
                </div>
                <strong className={styles.itemSubtotal}>
                  {formatPrice(item.unitPrice * item.quantity)}
                </strong>
              </li>
            ))}
          </ul>

          <dl className={styles.costBreakdown}>
            <div>
              <dt>Subtotal</dt>
              <dd>{formatPrice(order.subtotal)}</dd>
            </div>
            <div>
              <dt>Envío</dt>
              <dd>{formatPrice(order.shippingCost)}</dd>
            </div>
            <div>
              <dt>IVA</dt>
              <dd>{formatPrice(order.taxAmount)}</dd>
            </div>
            <div className={styles.breakdownTotal}>
              <dt>Total</dt>
              <dd>{formatPrice(order.totalAmount)}</dd>
            </div>
          </dl>

          <section className={styles.shippingSection}>
            <h3>Dirección de envío</h3>
            <address>
              <span>
                {shippingAddress.street} {shippingAddress.numExt}
                {shippingAddress.numInt
                  ? `, Int. ${shippingAddress.numInt}`
                  : ""}
              </span>
              <span>{shippingAddress.neighborhood}</span>
              <span>
                {shippingAddress.city}, {shippingAddress.state},{" "}
                {shippingAddress.zipCode}
              </span>
              <span>{shippingAddress.country}</span>
            </address>
          </section>

          {order.requiresInvoice && (
            <p className={styles.invoice}>
              RFC para factura: <strong>{order.rfc || "No disponible"}</strong>
            </p>
          )}
        </section>
      </div>
    </main>
  );
}
