export type ProductBadge = "NEW" | "HIT";

export const NEW_PRODUCT_DAYS = 14;
const DAY_MS = 24 * 60 * 60 * 1000;

export const newUntil = (createdAt: Date) => new Date(createdAt.getTime() + NEW_PRODUCT_DAYS * DAY_MS);

export function productBadge(p: { badge: "HIT" | null; createdAt: Date }, now = new Date()): ProductBadge | null {
  return now < newUntil(p.createdAt) ? "NEW" : p.badge;
}
