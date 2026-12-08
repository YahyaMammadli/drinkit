import { z } from "zod";

export const siteSettingsSchema = z
  .object({ winterMode: z.boolean().optional(), adminWinterMode: z.boolean().optional() })
  .refine((v) => v.winterMode !== undefined || v.adminWinterMode !== undefined, { message: "required" });
