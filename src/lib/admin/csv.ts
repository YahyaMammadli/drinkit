/** CSV для Excel: разделитель «;» (так его открывает русская локаль), BOM для UTF-8, кавычки по RFC 4180. */

const SEP = ";";

/** Значения, начинающиеся с = + - @, Excel выполнил бы как формулу — экранируем апострофом. */
export function csvCell(value: string | number | null | undefined) {
  if (value === null || value === undefined) return "";
  let s = String(value);
  if (typeof value === "string" && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCsv(header: string[], rows: (string | number | null | undefined)[][]) {
  const lines = [header, ...rows].map((r) => r.map(csvCell).join(SEP));
  return `﻿${lines.join("\r\n")}\r\n`;
}
