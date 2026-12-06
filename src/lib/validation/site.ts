import { z } from "zod";

export const siteSettingsSchema = z.object({ winterMode: z.boolean() });
