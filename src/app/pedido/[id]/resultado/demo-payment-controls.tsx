"use client";

import { useState } from "react";
import { simularPago } from "@/actions/checkout";
import styles from "./resultado.module.css";

export default function DemoPaymentControls({
  orderId,
}: {
  orderId: string;
}) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const simulate = async (outcome: "approved" | "rejected") => {
    setIsSubmitting(true);
    setError(null);
    try {
      const result = await simularPago(orderId, outcome);
      if (!result.success) {
        setError(result.error);
        return;
      }
      window.location.reload();
    } catch {
      setError("No se pudo simular el pago. Inténtalo de nuevo.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className={styles.demoPanel} aria-labelledby="demo-panel-title">
      <h2 id="demo-panel-title">Panel de demostración</h2>
      <p>Simula el resultado del pago para probar el flujo.</p>
      <div className={styles.demoControls}>
        <button
          type="button"
          disabled={isSubmitting}
          onClick={() => simulate("approved")}
        >
          Simular pago aprobado
        </button>
        <button
          type="button"
          disabled={isSubmitting}
          onClick={() => simulate("rejected")}
        >
          Simular pago rechazado
        </button>
        {error && (
          <p className={styles.demoError} role="alert">
            {error}
          </p>
        )}
      </div>
    </section>
  );
}
