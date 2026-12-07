-- «Новинка» теперь считается по дате добавления позиции (первые 14 дней), вручную ставится только «Хит».
UPDATE "Product" SET "badge" = NULL WHERE "badge" = 'NEW';

ALTER TYPE "ProductBadge" RENAME TO "ProductBadge_old";
CREATE TYPE "ProductBadge" AS ENUM ('HIT');
ALTER TABLE "Product" ALTER COLUMN "badge" TYPE "ProductBadge" USING ("badge"::text::"ProductBadge");
DROP TYPE "ProductBadge_old";
