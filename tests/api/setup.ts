import { afterAll, vi } from "vitest";

// Секреты только для тестов; DATABASE_URL обязателен — нужна настоящая база с миграциями
process.env.JWT_ACCESS_SECRET ||= "test-access-secret";
process.env.NEXTAUTH_SECRET ||= "test-nextauth-secret";
if (!process.env.DATABASE_URL) throw new Error("API-тестам нужен DATABASE_URL (база с применёнными миграциями)");

// Вне запроса Next.js cookie-сессии нет: без Bearer-токена пользователь — гость
vi.mock("next-auth", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next-auth")>()),
  getServerSession: async () => null,
}));

// Письма не отправляем — складываем в ящик, чтобы тест мог прочитать код
vi.mock("@/lib/mail", async () => {
  const { mailbox } = await import("./mailbox");
  return { sendCodeMail: async (mail: (typeof mailbox)[number]) => void mailbox.push(mail) };
});

afterAll(async () => {
  const { db } = await import("@/lib/db");
  await db.$disconnect();
});
