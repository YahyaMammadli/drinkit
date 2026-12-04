import { z } from "zod";

export const updateCurrenciesSchema = z.object({
  currencies: z
    .array(
      z.object({
        code: z.string().regex(/^[A-Z]{3}$/, "invalid"),
        rate: z.number().positive("rateInvalid").max(1_000_000, "invalid"),
        enabled: z.boolean(),
      }),
    )
    .min(1)
    .max(20),
});
