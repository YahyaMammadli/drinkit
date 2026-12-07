-- Названия категорий на английском и азербайджанском (пусто — показываем русское)
ALTER TABLE "Category" ADD COLUMN "nameEn" TEXT NOT NULL DEFAULT '',
ADD COLUMN "nameAz" TEXT NOT NULL DEFAULT '';

-- Переводы для стартовых категорий
UPDATE "Category" SET "nameEn" = 'Coffee', "nameAz" = 'Qəhvə' WHERE "slug" = 'coffee' AND "nameEn" = '';
UPDATE "Category" SET "nameEn" = 'Not coffee', "nameAz" = 'Qəhvəsiz' WHERE "slug" = 'not-coffee' AND "nameEn" = '';
UPDATE "Category" SET "nameEn" = 'Cold', "nameAz" = 'Soyuq' WHERE "slug" = 'cold' AND "nameEn" = '';
UPDATE "Category" SET "nameEn" = 'Food', "nameAz" = 'Yemək' WHERE "slug" = 'food' AND "nameEn" = '';
UPDATE "Category" SET "nameEn" = 'Desserts', "nameAz" = 'Desertlər' WHERE "slug" = 'desserts' AND "nameEn" = '';

-- Названия и описания позиций на английском и азербайджанском (пусто — показываем русское)
ALTER TABLE "Product" ADD COLUMN "nameEn" TEXT NOT NULL DEFAULT '',
ADD COLUMN "nameAz" TEXT NOT NULL DEFAULT '',
ADD COLUMN "descriptionEn" TEXT NOT NULL DEFAULT '',
ADD COLUMN "descriptionAz" TEXT NOT NULL DEFAULT '';

-- Переводы для стартовых позиций
UPDATE "Product" AS p SET "nameEn" = t.ne, "nameAz" = t.na, "descriptionEn" = t.de, "descriptionAz" = t.da
FROM (VALUES
  ('Флэт уайт', 'Flat white', 'Flet uayt', 'Double ristretto, milk', 'İkiqat ristretto, süd'),
  ('Капучино', 'Cappuccino', 'Kapuçino', 'Espresso, milk foam', 'Espresso, süd köpüyü'),
  ('Матча латте', 'Matcha latte', 'Matça latte', 'Matcha, coconut milk', 'Matça, kokos südü'),
  ('Бамбл', 'Bumble', 'Bambl', 'Espresso, orange, ice', 'Espresso, portağal, buz'),
  ('Круассан', 'Croissant', 'Kruassan', 'Buttery and flaky', 'Kərəyağlı, xırtıldayan'),
  ('Пряничный раф', 'Gingerbread raf', 'Zəncəfilli raf', 'Espresso, cream, gingerbread syrup, cinnamon', 'Espresso, qaymaq, zəncəfilli şirniyyat siropu, darçın'),
  ('Мандариновый латте', 'Tangerine latte', 'Mandarinli latte', 'Espresso, milk, tangerine and zest', 'Espresso, süd, mandarin və qabıq'),
  ('Какао с маршмеллоу', 'Cocoa with marshmallows', 'Marşmellou ilə kakao', 'Hot chocolate and a cloud of marshmallows', 'İsti şokolad və marşmellou buludu'),
  ('Облепиховый чай', 'Sea buckthorn tea', 'Çaytikanı çayı', 'Sea buckthorn, orange, honey and star anise', 'Çaytikanı, portağal, bal və cirə'),
  ('Имбирный пряник', 'Gingerbread cookie', 'Zəncəfilli peçenye', 'Glazed cookie, hand-painted', 'Şirəli peçenye, əl ilə bəzədilib'),
  ('Клубничный лимонад', 'Strawberry lemonade', 'Çiyələkli limonad', 'Strawberry, lime, mint and soda', 'Çiyələk, laym, nanə və soda'),
  ('Эспрессо-тоник', 'Espresso tonic', 'Espresso-tonik', 'Double espresso, tonic, orange, ice', 'İkiqat espresso, tonik, portağal, buz'),
  ('Раф с солёной карамелью и мисо', 'Salted caramel miso raf', 'Duzlu karamel və miso ilə raf', 'A new flavour from our baristas — tell us what you think', 'Baristalardan yeni dad — fikrini bildir')
) AS t(ru, ne, na, de, da)
WHERE p."name" = t.ru AND p."nameEn" = '';
