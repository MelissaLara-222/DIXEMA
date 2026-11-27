import "server-only";

import { MercadoPagoConfig, Order, Payment } from "mercadopago";

function getAccessToken() {
  const accessToken = process.env.MP_ACCESS_TOKEN;
  if (!accessToken) {
    throw new Error("MP_ACCESS_TOKEN es obligatorio para procesar pagos.");
  }
  return accessToken;
}

export function getMercadoPagoOrderClient() {
  return new Order(new MercadoPagoConfig({ accessToken: getAccessToken() }));
}

export function getMercadoPagoPaymentClient() {
  return new Payment(new MercadoPagoConfig({ accessToken: getAccessToken() }));
}

export function getAppUrl() {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL;
  if (!appUrl) {
    throw new Error("NEXT_PUBLIC_APP_URL es obligatorio para procesar pagos.");
  }

  const parsedUrl = new URL(appUrl);
  if (
    (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") ||
    parsedUrl.username ||
    parsedUrl.password
  ) {
    throw new Error("NEXT_PUBLIC_APP_URL debe ser una URL HTTP o HTTPS válida.");
  }

  return parsedUrl.origin;
}
