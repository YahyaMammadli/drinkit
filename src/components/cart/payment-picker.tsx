"use client";

import { CreditCardIcon, StoreIcon } from "lucide-react";
import { Field } from "@/components/ui/field";
import { useI18n } from "@/i18n/client";
import { BRAND_LABEL, cardBrand, formatCardNumber, formatExpiry } from "@/lib/payments/card";
import { cn } from "@/lib/utils";
import { cardSchema, type PaymentMethodValue } from "@/lib/validation/order";

export type CardDraft = { number: string; expiry: string; cvc: string };
export type CardErrors = Partial<Record<keyof CardDraft, string>>;
export const EMPTY_CARD: CardDraft = { number: "", expiry: "", cvc: "" };

/** Проверка карты до отправки — те же правила, что на сервере. Возвращает ключи ошибок по полям. */
export function checkCard(card: CardDraft): CardErrors {
  const res = cardSchema.safeParse(card);
  if (res.success) return {};
  const errors: CardErrors = {};
  for (const issue of res.error.issues) errors[issue.path[0] as keyof CardDraft] ??= issue.message;
  return errors;
}

type Props = {
  method: PaymentMethodValue;
  onMethod: (m: PaymentMethodValue) => void;
  card: CardDraft;
  onCard: (card: CardDraft) => void;
  errors: CardErrors;
};

/** Способ оплаты в корзине: при получении или картой онлайн (заглушка без банка). */
export function PaymentPicker({ method, onMethod, card, onCard, errors }: Props) {
  const { d, v } = useI18n();
  const c = d.cart;
  const brand = BRAND_LABEL[cardBrand(card.number)];
  const options = [
    { value: "ON_PICKUP" as const, label: c.payAtShop, Icon: StoreIcon },
    { value: "CARD" as const, label: c.payCard, Icon: CreditCardIcon },
  ];

  return (
    <div className="flex flex-col gap-3">
      <div role="radiogroup" aria-label={c.payment} className="grid grid-cols-2 gap-1 rounded-[14px] bg-muted p-1">
        {options.map(({ value, label, Icon }) => (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={method === value}
            onClick={() => onMethod(value)}
            className={cn(
              "flex flex-col items-center justify-center gap-1 rounded-[10px] px-2 py-2 text-[13px] font-semibold whitespace-nowrap transition-colors",
              method === value ? "bg-surface text-ink shadow-card" : "text-muted-foreground hover:text-ink",
            )}
          >
            <Icon className="size-4 shrink-0" aria-hidden />
            {label}
          </button>
        ))}
      </div>

      {method === "CARD" && (
        <div className="flex flex-col gap-3">
          <Field
            name="cardNumber"
            label={
              <span className="flex justify-between">
                {c.cardNumber}
                {brand && <span className="font-extrabold text-ink">{brand}</span>}
              </span>
            }
            inputMode="numeric"
            autoComplete="cc-number"
            placeholder="0000 0000 0000 0000"
            value={card.number}
            onChange={(e) => onCard({ ...card, number: formatCardNumber(e.target.value) })}
            error={v(errors.number)}
          />
          <div className="grid grid-cols-2 gap-3">
            <Field
              name="cardExpiry"
              label={c.cardExpiry}
              inputMode="numeric"
              autoComplete="cc-exp"
              placeholder="12/28"
              value={card.expiry}
              onChange={(e) => onCard({ ...card, expiry: formatExpiry(e.target.value) })}
              error={v(errors.expiry)}
            />
            <Field
              name="cardCvc"
              label={c.cardCvc}
              type="password"
              inputMode="numeric"
              autoComplete="cc-csc"
              placeholder="•••"
              maxLength={4}
              value={card.cvc}
              onChange={(e) => onCard({ ...card, cvc: e.target.value.replace(/\D/g, "") })}
              error={v(errors.cvc)}
            />
          </div>
        </div>
      )}
    </div>
  );
}
