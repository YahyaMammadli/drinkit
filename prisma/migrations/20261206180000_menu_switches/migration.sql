-- CreateEnum
CREATE TYPE "MenuKind" AS ENUM ('PERMANENT', 'WINTER', 'SUMMER', 'EXPERIMENTAL');

-- AlterTable
ALTER TABLE "Product" ADD COLUMN     "menu" "MenuKind" NOT NULL DEFAULT 'PERMANENT';

-- CreateTable
CREATE TABLE "MenuSwitch" (
    "kind" "MenuKind" NOT NULL,
    "enabled" BOOLEAN NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MenuSwitch_pkey" PRIMARY KEY ("kind")
);

-- Позиции из категорий «только зимой» переходят в зимнее меню
UPDATE "Product" SET "menu" = 'WINTER'
WHERE "categoryId" IN (SELECT "id" FROM "Category" WHERE "winterOnly" = true);

-- Если зимняя тема сейчас включена, зимнее меню остаётся на сайте
INSERT INTO "MenuSwitch" ("kind", "enabled", "updatedAt")
SELECT 'WINTER', true, CURRENT_TIMESTAMP FROM "SiteSettings" WHERE "id" = 1 AND "winterMode" = true;

-- AlterTable
ALTER TABLE "Category" DROP COLUMN "winterOnly";

-- CreateIndex
CREATE INDEX "Product_menu_idx" ON "Product"("menu");
