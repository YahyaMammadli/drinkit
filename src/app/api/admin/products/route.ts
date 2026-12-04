import { requireAuth, STAFF_ROLES } from "@/lib/api/guard";
import { json, parseBody, route } from "@/lib/api/handler";
import { createProduct, listCategories, listProducts } from "@/lib/admin/menu";
import { productSchema } from "@/lib/validation/admin";

/** Все позиции, включая скрытые категории и позиции без размеров. */
export const GET = route(async (req) => {
  await requireAuth(req, { roles: STAFF_ROLES });
  const [products, categories] = await Promise.all([listProducts(), listCategories()]);
  return json({ products, categories });
});

export const POST = route(async (req) => {
  await requireAuth(req, { roles: STAFF_ROLES });
  return json({ product: await createProduct(await parseBody(req, productSchema)) }, 201);
});
