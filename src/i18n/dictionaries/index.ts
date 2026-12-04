import type { Locale } from "../config";
import az from "./az";
import en from "./en";
import ru, { type Dictionary } from "./ru";

/** Все словари — для сервера (API, письма). На клиент уходит только словарь текущей локали. */
export const dictionaries: Record<Locale, Dictionary> = { ru, en, az };
export type { Dictionary };
