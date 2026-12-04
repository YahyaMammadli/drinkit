-- AlterTable
ALTER TABLE "User" ADD COLUMN     "locale" TEXT NOT NULL DEFAULT 'ru';

-- CreateTable
CREATE TABLE "Currency" (
    "code" TEXT NOT NULL,
    "symbol" TEXT NOT NULL,
    "rate" DECIMAL(12,4) NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Currency_pkey" PRIMARY KEY ("code")
);


-- Базовые валюты (курс — рублей за 1 единицу; суперадмин меняет в админке)
INSERT INTO "Currency" ("code", "symbol", "rate", "enabled", "sortOrder", "updatedAt") VALUES
  ('RUB', '₽', 1, true, 0, CURRENT_TIMESTAMP),
  ('USD', '$', 92, true, 1, CURRENT_TIMESTAMP),
  ('EUR', '€', 100, true, 2, CURRENT_TIMESTAMP),
  ('AZN', '₼', 54, true, 3, CURRENT_TIMESTAMP)
ON CONFLICT ("code") DO NOTHING;
