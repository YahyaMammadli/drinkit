"use client";

import { MinusIcon, PlusIcon, XIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useCallback, useEffect, useState } from "react";
import { type CardDraft, type CardErrors, EMPTY_CARD, PaymentPicker, checkCard } from "@/components/cart/payment-picker";
import { ProductVisual } from "@/components/menu/product-visual";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useI18n } from "@/i18n/client";
import { refreshRates, useMoney } from "@/lib/currency/use-money";
import { apiError, http } from "@/lib/http";
import type { Menu, MenuProduct, PublicShop } from "@/lib/menu/types";
import type { PaymentMethodValue } from "@/lib/validation/order";
import { MAX_QTY, cartTotals, useCart, useHydrated } from "@/stores/cart";
import { SnowCap } from "@/components/winter/snow-cap";

export function CartView() {
  const { d, t, href, locale } = useI18n();
  const { money, code, convert } = useMoney();
  const router = useRouter();
  const hydrated = useHydrated();
  const { data: session, status } = useSession();
  const { lines, shopId, comment, setQty, remove, setShop, setComment, clear, reprice } = useCart();
  const [shops, setShops] = useState<PublicShop[] | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  // Данные карты — только в памяти страницы, в localStorage не попадают
  const [method, setMethod] = useState<PaymentMethodValue>("ON_PICKUP");
  const [card, setCard] = useState<CardDraft>(EMPTY_CARD);
  const [cardErrors, setCardErrors] = useState<CardErrors>({});
  const { total } = cartTotals(lines);

  useEffect(() => {
    http.get<{ shops: PublicShop[] }>("/shops").then(({ data }) => setShops(data.shops)).catch(() => setShops([]));
  }, []);

  // Корзина хранит цены на момент добавления — сверяем с текущим меню, чтобы показать и списать одну и ту же сумму
  const refreshPrices = useCallback(
    () =>
      http
        .get<{ menu: Menu }>("/menu")
        .then(({ data }) => reprice(new Map<string, MenuProduct>(data.menu.flatMap((c) => c.products.map((p) => [p.id, p] as const)))))
        .catch(() => {}),
    [reprice],
  );
  // заодно названия позиций приходят на текущем языке — при смене языка перезапрашиваем
  useEffect(() => {
    if (hydrated) void refreshPrices();
  }, [hydrated, refreshPrices, locale]);

  const openShops = shops?.filter((s) => s.acceptsOrders) ?? [];
  // Единственная открытая кофейня выбирается сама; выбранная ранее, но закрытая — сбрасывается
  const selectedShop = openShops.find((s) => s.id === shopId) ?? (openShops.length === 1 ? openShops[0] : undefined);

  if (!hydrated) return <div className="mt-8 h-40 animate-pulse rounded-[28px] bg-card" />;

  if (lines.length === 0) {
    return (
      <div className="relative mt-8 flex flex-col items-center gap-4 overflow-hidden rounded-[28px] bg-card px-6 py-16 text-center">
        <SnowCap seasonal />
        <p className="text-lg font-semibold">{d.cart.empty}</p>
        <Button asChild size="lg"><Link href={href("/menu")}>{d.common.openMenu}</Link></Button>
      </div>
    );
  }

  async function checkout() {
    setError("");
    if (status !== "authenticated") {
      router.push(`${href("/login")}?callbackUrl=${encodeURIComponent(href("/cart"))}`);
      return;
    }
    if (!selectedShop) {
      setError(d.cart.chooseShop);
      return;
    }
    if (method === "CARD") {
      const errs = checkCard(card);
      setCardErrors(errs);
      if (Object.keys(errs).length) return;
    }
    setLoading(true);
    try {
      const { data } = await http.post<{ order: { id: string } }>("/orders", {
        shopId: selectedShop.id,
        comment,
        items: lines.map((l) => ({ productId: l.productId, sizeId: l.sizeId, optionIds: l.optionIds, quantity: l.quantity })),
        payment: method === "CARD" ? { method, card } : { method },
        currency: code,
        expectedTotal: convert(total),
      });
      clear();
      router.push(href(`/orders/${data.order.id}`));
    } catch (e) {
      const err = apiError(e, d.errors.NETWORK);
      if (err.code === "PRICE_CHANGED" || err.code === "CURRENCY_UNAVAILABLE") void Promise.all([refreshPrices(), refreshRates()]);
      // ошибки полей карты с сервера: payment.card.number → number
      const fromServer = Object.fromEntries(
        Object.entries(err.fields).flatMap(([k, msg]) => (k.startsWith("payment.card.") ? [[k.slice("payment.card.".length), msg]] : [])),
      );
      setCardErrors(fromServer);
      setError(err.message);
      setLoading(false);
    }
  }

  const notVerified = status === "authenticated" && !session?.user.emailVerified;

  return (
    <div className="mt-8 grid gap-6 md:grid-cols-[1fr_320px]">
      <ul className="flex flex-col gap-3">
        {lines.map((l, i) => (
          <li key={l.key} className="flex gap-4 rounded-[24px] bg-card p-3 pr-5">
            <ProductVisual name={l.name} imageUrl={l.imageUrl} index={i} className="size-20 shrink-0 rounded-[18px]" />
            <div className="flex min-w-0 flex-1 flex-col">
              <div className="flex items-start justify-between gap-2">
                <span className="font-bold">{l.name}</span>
                <Button variant="link" className="text-faint hover:text-danger" onClick={() => remove(l.key)} aria-label={t(d.common.remove, { name: l.name })}>
                  <XIcon />
                </Button>
              </div>
              <span className="text-sm text-muted-foreground">{[l.sizeLabel, ...l.optionNames].join(" · ")}</span>
              <div className="mt-auto flex items-center justify-between pt-2">
                <div className="flex items-center gap-1 rounded-full bg-muted p-1">
                  <Button variant="outline" size="icon-sm" className="border-0" aria-label={d.common.less} onClick={() => setQty(l.key, l.quantity - 1)}><MinusIcon /></Button>
                  <span className="w-7 text-center text-sm font-bold">{l.quantity}</span>
                  <Button variant="outline" size="icon-sm" className="border-0" aria-label={d.common.more} disabled={l.quantity >= MAX_QTY} onClick={() => setQty(l.key, l.quantity + 1)}><PlusIcon /></Button>
                </div>
                <span className="font-extrabold">{money(l.unitPrice * l.quantity)}</span>
              </div>
            </div>
          </li>
        ))}
      </ul>

      <aside className="relative flex h-fit flex-col gap-4 overflow-hidden rounded-[28px] bg-card p-6 winter:pt-8">
        <SnowCap seasonal />
        {shops && openShops.length === 0 && (
          <p className="rounded-[14px] bg-pink px-4 py-3 text-sm font-medium">{d.cart.noShops}</p>
        )}
        {openShops.length > 1 && (
          <div className="flex flex-col gap-1.5">
            <span className="text-[13px] font-semibold text-label">{d.cart.shop}</span>
            <Select value={selectedShop?.id ?? ""} onValueChange={setShop}>
              <SelectTrigger className="h-12 w-full rounded-[14px] border-0 bg-muted px-4 text-[15px]" aria-label={d.cart.shop}>
                <SelectValue placeholder={d.cart.chooseShop} />
              </SelectTrigger>
              <SelectContent>
                {openShops.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        )}
        {selectedShop && (
          <div className="text-sm">
            <p className="font-semibold">{selectedShop.name}</p>
            <p className="text-muted-foreground">{selectedShop.address} · {selectedShop.openingHours}</p>
          </div>
        )}
        <p className="rounded-[14px] bg-muted px-4 py-3 text-sm">⏱ {d.cart.asap}</p>
        <PaymentPicker
          method={method}
          onMethod={setMethod}
          card={card}
          onCard={(next) => {
            setCard(next);
            setCardErrors({});
          }}
          errors={cardErrors}
        />
        <label className="flex flex-col gap-1.5">
          <span className="text-[13px] font-semibold text-label">{d.cart.comment}</span>
          <textarea value={comment} maxLength={300} rows={2} onChange={(e) => setComment(e.target.value)}
            placeholder={d.cart.commentPlaceholder} className="resize-none rounded-[14px] bg-muted px-4 py-3 text-[15px] outline-none placeholder:text-faint focus:ring-2 focus:ring-ring" />
        </label>
        <div className="flex items-center justify-between text-lg font-extrabold">
          <span>{d.cart.total}</span><span>{money(total)}</span>
        </div>
        {notVerified && (
          <p className="rounded-[14px] bg-lime px-4 py-3 text-sm font-medium text-coal">
            {d.cart.verifyBefore} <Link href={href("/verify-email")} className="font-bold underline">{d.cart.verifyLink}</Link>.
          </p>
        )}
        {error && <p role="alert" className="text-sm font-medium text-danger">{error}</p>}
        <Button onClick={checkout} loading={loading} disabled={notVerified || (shops !== null && openShops.length === 0)}>
          {status !== "authenticated" ? d.cart.loginAndCheckout : method === "CARD" ? t(d.cart.payAndCheckout, { total: money(total) }) : d.cart.checkout}
        </Button>
      </aside>
    </div>
  );
}
