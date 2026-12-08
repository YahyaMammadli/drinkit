import { requireAuth, STAFF_ROLES } from "@/lib/api/guard";
import { json, route } from "@/lib/api/handler";
import { saveUpload } from "@/lib/admin/uploads";
import { AppError } from "@/lib/auth/errors";

export const POST = route(async (req) => {
  await requireAuth(req, { roles: STAFF_ROLES });
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) throw new AppError(400, "UPLOAD_TYPE");
  return json({ url: await saveUpload(file) }, 201);
});
