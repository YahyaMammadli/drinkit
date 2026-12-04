import { connection } from "next/server";
import { json, route } from "@/lib/api/handler";
import { getPublicShops } from "@/lib/menu/queries";

export const GET = route(async () => {
  await connection();
  return json({ shops: await getPublicShops() });
});
