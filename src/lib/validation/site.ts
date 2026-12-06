import { z } from "zod";

/** Можно менять оба переключателя сразу или по одному, но хотя бы один. */
export const siteSettingsSchema = z
  .object({ winterMode: z.boolean().optional(), adminWinterMode: z.boolean().optional() })
  .refine((v) => v.winterMode !== undefined || v.adminWinterMode !== undefined, { message: "required" });
