"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Check, Clock3, Truck } from "lucide-react";
import Navbar from "@/componentes/Navbar";
import styles from "./comprobante.module.css";

export type ComprobanteData = {
  orderId: string;
  orderNumber: string;
  status: string;
  date: string;
  paymentMethod: string;
  isDemoPayment: boolean;
  itemsCount: number;
  subtotal: string;
  shippingCost: string;
  taxAmount: string;
  totalAmount: string;
  totalLabel: string;
  requiresInvoice: boolean;
  rfc: string | null;
  items: {
    id: string;
    title: string;
    image: string;
    quantity: number;
    unitPrice: string;
    subtotal: string;
  }[];
  shippingAddress: string[];
};

export default function ComprobanteClient({
  data,
}: {
  data: ComprobanteData;
}) {
  const [copyMessage, setCopyMessage] = useState("");
  const isPending = data.status === "PENDING";
  const isCancelled = data.status === "CANCELLED";
  const receiptSummary = `Pedido ${data.orderNumber}\nTotal: ${data.totalAmount}\nFecha: ${data.date}`;

  const copySummary = async () => {
    try {
      await navigator.clipboard.writeText(receiptSummary);
      setCopyMessage("Resumen copiado");
    } catch {
      setCopyMessage("No se pudo copiar el resumen.");
    }
  };

  return (
    <main className={styles.page}>
      <Navbar />
      <header className={styles.header}>
        <Link
          href="/mis_pedidos"
          className={styles.backLink}
          aria-label="Volver a mis pedidos"
        >
          <ArrowLeft size={23} />
        </Link>
        <h1>Comprobante de compra</h1>
      </header>

      <section className={styles.card}>
        <div className={styles.statusBlock} aria-live="polite">
          {isPending ? (
            <Clock3 className={styles.statusIcon} size={38} />
          ) : isCancelled ? (
            <p className={styles.cancelled}>Pedido cancelado</p>
          ) : (
            <>
              <Check className={styles.statusIcon} size={38} />
              <h2>Compra exitosa</h2>
            </>
          )}
          {isPending && <h2>Pedido pendiente de pago</h2>}
          {isPending && (
            <Link
              href={`/pedido/${data.orderId}/resultado`}
              className={styles.primaryButton}
            >
              Continuar con el pago
            </Link>
          )}
        </div>

        <div className={styles.brand}>
          <img src="/images/logo-dixema.png" alt="Dixema" />
          <span>Dixema</span>
        </div>
        <hr className={styles.divider} />

        <dl className={styles.summary}>
          <div className={styles.summaryRow}>
            <dt>Número de pedido</dt>
            <dd>{data.orderNumber}</dd>
          </div>
          <div className={styles.summaryRow}>
            <dt>Fecha</dt>
            <dd>{data.date}</dd>
          </div>
          <div className={styles.summaryRow}>
            <dt>Método de pago</dt>
            <dd>
              <span>{data.paymentMethod}</span>
              {data.isDemoPayment && !isCancelled && (
                <span className={styles.demoBadge}>Pago de demostración</span>
              )}
            </dd>
          </div>
          <div className={styles.summaryRow}>
            <dt>Cantidad de artículos</dt>
            <dd>{data.itemsCount}</dd>
          </div>
          <div className={styles.summaryRow}>
            <dt>Subtotal</dt>
            <dd>{data.subtotal}</dd>
          </div>
          <div className={styles.summaryRow}>
            <dt>Envío</dt>
            <dd>{data.shippingCost}</dd>
          </div>
          <div className={styles.summaryRow}>
            <dt>IVA</dt>
            <dd>{data.taxAmount}</dd>
          </div>
          {data.requiresInvoice && (
            <div className={styles.summaryRow}>
              <dt>Factura</dt>
              <dd>{data.rfc || "RFC no disponible"}</dd>
            </div>
          )}
          <div className={`${styles.summaryRow} ${styles.totalRow}`}>
            <dt>{data.totalLabel}</dt>
            <dd>{data.totalAmount}</dd>
          </div>
        </dl>

        <section className={styles.section}>
          <h3>Artículos</h3>
          <ul className={styles.items}>
            {data.items.map((item) => (
              <li key={item.id} className={styles.item}>
                <img src={item.image} alt="" />
                <div className={styles.itemInfo}>
                  <strong>{item.title}</strong>
                  <span>
                    {item.quantity} × {item.unitPrice}
                  </span>
                </div>
                <strong className={styles.itemSubtotal}>{item.subtotal}</strong>
              </li>
            ))}
          </ul>
        </section>

        <section className={styles.section}>
          <h3>Dirección de envío</h3>
          <address className={styles.address}>
            {data.shippingAddress.map((line) => (
              <span key={line}>{line}</span>
            ))}
          </address>
        </section>

        <div className={styles.actions}>
          <button className={styles.secondaryButton} type="button" disabled>
            Descargar PDF <span>Próximamente</span>
          </button>
          <button
            className={styles.secondaryButton}
            type="button"
            onClick={() => void copySummary()}
          >
            Compartir recibo
          </button>
          {copyMessage && (
            <p className={styles.copyMessage} role="status">
              {copyMessage}
            </p>
          )}
          <Link
            href={`/pedido/${data.orderId}/rastreo`}
            className={styles.primaryButton}
          >
            <Truck size={18} />
            Ir a rastrear pedido
          </Link>
          <Link href="/iniciousuarios" className={styles.secondaryButton}>
            ← Volver al inicio
          </Link>
        </div>
      </section>
    </main>
  );
}
