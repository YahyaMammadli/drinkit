-- Заказ оформляется в выбранной валюте: валюта, курс на момент оформления и сумма к оплате
ALTER TABLE "Order" ADD COLUMN "currency" TEXT NOT NULL DEFAULT 'RUB',
ADD COLUMN "currencyRate" DECIMAL(12,4) NOT NULL DEFAULT 1,
ADD COLUMN "amount" DECIMAL(12,2);
UPDATE "Order" SET "amount" = "total";
ALTER TABLE "Order" ALTER COLUMN "amount" SET NOT NULL;

ALTER TABLE "Payment" ALTER COLUMN "amount" SET DATA TYPE DECIMAL(12,2),
ADD COLUMN "currency" TEXT NOT NULL DEFAULT 'RUB';
