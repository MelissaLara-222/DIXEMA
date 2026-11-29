This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Mercado Pago Checkout Pro

The checkout uses Mercado Pago's Orders API and the official Node.js SDK. Configure
`MP_ACCESS_TOKEN`, `MP_WEBHOOK_SECRET`, and `NEXT_PUBLIC_APP_URL` in `.env`.
Use an application test access token and the webhook signing secret configured
for that application. Never expose the access token in client-side code.

Set `PAYMENT_MODE=demo` to create orders without calling Mercado Pago and simulate
approved or rejected results from the order result page. Rejected simulations
leave the order pending. Set `PAYMENT_MODE=mercadopago` (the default when the
variable is missing or invalid) to use the standard Mercado Pago checkout.

For local testing:

1. Create a Mercado Pago application and copy its **test** Access Token.
2. Apply pending database migrations with `npx prisma migrate deploy`. Set
   `NEXT_PUBLIC_APP_URL` to `http://localhost:3000`, then run `npm run dev`.
3. Expose port 3000 with a tunnel, for example `ngrok http 3000`. Set
   `NEXT_PUBLIC_APP_URL` to the tunnel's HTTPS URL and restart the app.
4. In the Mercado Pago application, configure the test Webhook URL as
   `<tunnel-https-url>/api/webhooks/mercadopago`, enable **Orders** notifications,
   and copy the generated signing secret to `MP_WEBHOOK_SECRET`.
5. Create or use a buyer account in this app, start checkout, and complete the
   payment in an incognito Mercado Pago checkout using the test card details
   and cardholder names documented in Mercado Pago's
   [Checkout Pro test purchase guide](https://www.mercadopago.com.mx/developers/es/docs/checkout-pro-orders/integration-test/test-purchase-with-card).
   `APRO` simulates approval, `OTHE` rejection, and `CONT` a pending payment.
   Mercado Pago's current Orders API test flow does not require a separate
   Mercado Pago test buyer account.

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
