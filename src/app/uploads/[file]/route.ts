import { readUpload } from "@/lib/admin/uploads";

/** Раздача загруженных фото. Имя файла — случайный UUID, содержимое не меняется: кэшируем надолго. */
export async function GET(_req: Request, ctx: RouteContext<"/uploads/[file]">) {
  const { file } = await ctx.params;
  const found = await readUpload(file);
  if (!found) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(found.data), {
    headers: {
      "Content-Type": found.mime,
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
