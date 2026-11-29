"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Check, Copy } from "lucide-react";
import Navbar from "@/componentes/Navbar";
import styles from "./rastreo.module.css";

type Props = {
  data: {
    orderId: string;
    orderNumber: string;
    status: string;
    carrier: string | null;
    trackingNumber: string | null;
    createdAt: string;
    shippedAt: string | null;
  };
};

const steps = [
  { status: "PENDING", label: "Pendiente de pago" },
  { status: "PAYMENT_CONFIRMED", label: "Confirmado" },
  { status: "PROCESSING", label: "En preparación" },
  { status: "SHIPPED", label: "En camino" },
  { status: "DELIVERED", label: "Entregado" },
];

export default function RastreoClient({ data }: Props) {
  const [copyMessage, setCopyMessage] = useState("");
  const currentStep = steps.findIndex((step) => step.status === data.status);
  const isCancelled = data.status === "CANCELLED";

  const copyTrackingNumber = async () => {
    if (!data.trackingNumber) return;
    try {
      await navigator.clipboard.writeText(data.trackingNumber);
      setCopyMessage("Número de guía copiado");
    } catch {
      setCopyMessage("No se pudo copiar el número de guía.");
    }
  };

  return (
    <main className={styles.page}>
      <Navbar />
      <header className={styles.header}>
        <Link
          href={`/pedido/${data.orderId}`}
          className={styles.backLink}
          aria-label="Volver al comprobante"
        >
          <ArrowLeft size={23} />
        </Link>
        <h1>Rastrear pedido</h1>
      </header>

      <div className={styles.content}>
        <section className={styles.card}>
          <h2>Información del envío</h2>
          <dl className={styles.shippingInfo}>
            <div>
              <dt>Paquetería</dt>
              <dd>{data.carrier || "Aún no asignada"}</dd>
            </div>
            <div>
              <dt>Número de guía</dt>
              <dd className={styles.trackingValue}>
                {data.trackingNumber || "Aún no hay guía asignada"}
                {data.trackingNumber && (
                  <button
                    type="button"
                    className={styles.copyButton}
                    onClick={() => void copyTrackingNumber()}
                    aria-label="Copiar número de guía"
                  >
                    <Copy size={17} />
                  </button>
                )}
              </dd>
            </div>
            <div>
              <dt>Fecha de envío</dt>
              <dd>{data.shippedAt || "Pendiente"}</dd>
            </div>
          </dl>
          {copyMessage && (
            <p className={styles.copyMessage} role="status">
              {copyMessage}
            </p>
          )}
        </section>

        <section className={`${styles.card} ${styles.timelineCard}`}>
          <h2>Estado del pedido</h2>
          {isCancelled ? (
            <p className={styles.cancelled}>Este pedido fue cancelado</p>
          ) : (
            <ol className={styles.timeline}>
              {steps.map((step, index) => {
                const isComplete = index < currentStep;
                const isCurrent = index === currentStep;
                const stepDate =
                  index === 0 ? data.createdAt : data.shippedAt;

                return (
                  <li
                    className={styles.step}
                    key={step.status}
                    aria-current={isCurrent ? "step" : undefined}
                  >
                    <span
                      className={`${styles.stepCircle} ${
                        isComplete
                          ? styles.complete
                          : isCurrent
                            ? styles.current
                            : styles.future
                      }`}
                    >
                      {isComplete ? <Check size={16} /> : index + 1}
                    </span>
                    <div className={styles.stepContent}>
                      <div className={styles.stepHeading}>
                        <strong>{step.label}</strong>
                        {isCurrent && (
                          <span className={styles.currentLabel}>ACTUAL</span>
                        )}
                      </div>
                      {(index === 0 || step.status === "SHIPPED") &&
                        stepDate && (
                        <span className={styles.stepDate}>
                          {stepDate}
                        </span>
                      )}
                      {!isComplete && !isCurrent && (
                        <span className={styles.stepDate}>Pendiente</span>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </section>

        <Link
          href={`/pedido/${data.orderId}`}
          className={styles.secondaryButton}
        >
          Ver comprobante
        </Link>
        <Link href="/iniciousuarios" className={styles.secondaryButton}>
          ← Volver al inicio
        </Link>
      </div>
    </main>
  );
}
