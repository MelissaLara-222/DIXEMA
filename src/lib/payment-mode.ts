export type PaymentMode = "demo" | "mercadopago";

export function getPaymentMode(): PaymentMode {
  return process.env.PAYMENT_MODE === "demo" ? "demo" : "mercadopago";
}
