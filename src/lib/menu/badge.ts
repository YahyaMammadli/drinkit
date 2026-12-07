/**
 * Бейджи позиций — общий модуль для сервера и клиента.
 * «Хит» ставят вручную в админке, «Новинка» — автоматически: первые две недели после добавления позиции.
 */
export type ProductBadge = "NEW" | "HIT";

export const NEW_PRODUCT_DAYS = 14;
const DAY_MS = 24 * 60 * 60 * 1000;

/** До какого момента позиция считается новинкой. */
export const newUntil = (createdAt: Date) => new Date(createdAt.getTime() + NEW_PRODUCT_DAYS * DAY_MS);

/** Бейдж, который видит гость: пока позиция новая — «Новинка», потом — ручной бейдж (если есть). */
export function productBadge(p: { badge: "HIT" | null; createdAt: Date }, now = new Date()): ProductBadge | null {
  return now < newUntil(p.createdAt) ? "NEW" : p.badge;
}
