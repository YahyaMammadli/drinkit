import type { Locale } from "../config";
import az from "./az";
import en from "./en";
import ru, { type Dictionary } from "./ru";

export const dictionaries: Record<Locale, Dictionary> = { ru, en, az };
export type { Dictionary };
