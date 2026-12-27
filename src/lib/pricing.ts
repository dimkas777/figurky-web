import type { Prices, SizeId } from "./config";

export type Delivery = "packeta" | "courier" | "pickup";
export type Payment = "card" | "transfer" | "cod";

export interface OrderOptions {
  size: SizeId;
  people: 1 | 2;
  baseText: string;
  express: boolean;
  delivery: Delivery;
  payment: Payment;
}

export function quote(p: Prices, o: OrderOptions) {
  const lines: { label: string; value: number }[] = [];
  const base = p[o.size];
  lines.push({ label: "Figúrka", value: base });
  if (o.people === 2) lines.push({ label: "Druhá postava", value: round(base * (p.secondPct / 100)) });
  if (o.baseText.trim() && o.size !== "privesok") lines.push({ label: "Text na podstavci", value: p.baseText });
  if (o.express) lines.push({ label: "Prednostná výroba", value: p.express });
  const goods = round(lines.reduce((a, l) => a + l.value, 0));
  const shipping = o.delivery === "pickup" ? 0 : o.delivery === "courier" ? p.courier : goods >= p.freeFrom ? 0 : p.packeta;
  const cod = o.payment === "cod" ? p.cod : 0;
  return { lines, goods, shipping, cod, total: round(goods + shipping + cod), codAllowed: goods <= p.codMax };
}

const round = (n: number) => Math.round(n * 100) / 100;

export const eur = (n: number) =>
  n.toLocaleString("sk-SK", { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 }) + "\u00a0€";

/** Pripočíta pracovné dni (bez sviatkov) */
export function addWorkdays(from: Date, days: number) {
  const d = new Date(from);
  while (days > 0) {
    d.setDate(d.getDate() + 1);
    if (d.getDay() !== 0 && d.getDay() !== 6) days--;
  }
  return d;
}

export const longDate = (d: Date | string) => new Date(d).toLocaleDateString("sk-SK", { day: "numeric", month: "long", year: "numeric" });
