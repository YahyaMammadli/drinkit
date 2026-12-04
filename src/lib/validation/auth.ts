import { z } from "zod";

/** Сообщения — ключи словаря validation.*: переводятся на клиенте (useI18n().v) и в API (route()). */

/** Общие схемы: используются и в формах, и в Route Handlers. */

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email("emailInvalid"));

export const passwordSchema = z
  .string()
  .min(8, "passwordMin")
  .max(72, "passwordMax")
  .regex(/\d/, "passwordDigit")
  .regex(/[A-ZА-ЯЁ]/, "passwordUpper");

export const codeSchema = z.string().regex(/^\d{6}$/, "codeFormat");

export const registerSchema = z
  .object({
    name: z.string().trim().min(2, "nameRequired").max(60),
    phone: z
      .string()
      .trim()
      .max(20)
      .regex(/^[+\d\s()-]*$/, "phoneInvalid")
      .optional()
      .transform((v) => (v ? v : undefined)),
    email: emailSchema,
    password: passwordSchema,
    passwordConfirm: z.string(),
    acceptTerms: z.literal(true, { error: "acceptTerms" }),
  })
  .refine((d) => d.password === d.passwordConfirm, {
    path: ["passwordConfirm"],
    message: "passwordsMismatch",
  });
export type RegisterInput = z.input<typeof registerSchema>;

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "passwordRequired"),
  remember: z.boolean().default(true),
});
export type LoginInput = z.input<typeof loginSchema>;

export const verifyEmailSchema = z.object({ email: emailSchema, code: codeSchema });

export const resendCodeSchema = z.object({
  email: emailSchema,
  purpose: z.enum(["EMAIL_VERIFY", "PASSWORD_RESET"]).default("EMAIL_VERIFY"),
});

export const forgotPasswordSchema = z.object({ email: emailSchema });

export const resetPasswordSchema = z
  .object({
    email: emailSchema,
    code: codeSchema,
    password: passwordSchema,
    passwordConfirm: z.string(),
  })
  .refine((d) => d.password === d.passwordConfirm, {
    path: ["passwordConfirm"],
    message: "passwordsMismatch",
  });

export const refreshSchema = z.object({ refreshToken: z.string().min(20) });
