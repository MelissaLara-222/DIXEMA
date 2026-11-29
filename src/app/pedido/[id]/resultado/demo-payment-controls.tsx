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
    <div className={styles.demoControls}>
      <button
        className={styles.approveButton}
        type="button"
        disabled={isSubmitting}
        onClick={() => simulate("approved")}
      >
        Simular pago aprobado
      </button>
      <button
        className={styles.rejectButton}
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
  );
}
