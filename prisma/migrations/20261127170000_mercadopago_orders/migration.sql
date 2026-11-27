-- Persist Mercado Pago's Orders API identifier and latest payment status.
ALTER TABLE "Order"
ADD COLUMN "mpOrderId" TEXT,
ADD COLUMN "mpPaymentStatus" TEXT;

CREATE UNIQUE INDEX "Order_mpOrderId_key" ON "Order"("mpOrderId");
