import { z } from "zod";

/** Общие схемы: используются и в формах, и в Route Handlers. */

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email("Введите корректный email"));

export const passwordSchema = z
  .string()
  .min(8, "Минимум 8 символов")
  .max(72, "Максимум 72 символа")
  .regex(/\d/, "Нужна хотя бы одна цифра")
  .regex(/[A-ZА-ЯЁ]/, "Нужна хотя бы одна заглавная буква");

export const codeSchema = z.string().regex(/^\d{6}$/, "Код состоит из 6 цифр");

export const registerSchema = z
  .object({
    name: z.string().trim().min(2, "Введите имя").max(60),
    phone: z
      .string()
      .trim()
      .max(20)
      .regex(/^[+\d\s()-]*$/, "Некорректный телефон")
      .optional()
      .transform((v) => (v ? v : undefined)),
    email: emailSchema,
    password: passwordSchema,
    passwordConfirm: z.string(),
    acceptTerms: z.literal(true, { error: "Нужно принять условия" }),
  })
  .refine((d) => d.password === d.passwordConfirm, {
    path: ["passwordConfirm"],
    message: "Пароли не совпадают",
  });
export type RegisterInput = z.input<typeof registerSchema>;

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Введите пароль"),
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
    message: "Пароли не совпадают",
  });

export const refreshSchema = z.object({ refreshToken: z.string().min(20) });
