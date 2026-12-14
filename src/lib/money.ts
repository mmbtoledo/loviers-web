/**
 * Exact money and weight arithmetic (documentation Chapter IV, NFR-01).
 *
 * Why this file exists: JavaScript numbers are binary floating point, so
 * 1.005 * 1 can come out as 1.00 instead of 1.01. Every amount and weight in
 * this app is therefore a STRING ("1030.00", "2.500") and all math goes through
 * Decimal, rounding half-up to the centavo like the documented routine:
 *   line total = quantity (kg, 3 decimals) x unit price (pesos, 2 decimals)
 *   change     = amount received - final total
 */
import Decimal from "decimal.js";

const Dec = Decimal.clone({ precision: 40, rounding: Decimal.ROUND_HALF_UP });

export type Money = string; // e.g. "1030.00"
export type Kg = string; // e.g. "2.500"

const MONEY_RE = /^\d{1,8}(\.\d{1,2})?$/;
const KG_RE = /^\d{1,7}(\.\d{1,3})?$/;

export const isMoney = (s: string) => MONEY_RE.test(s.trim());
export const isKg = (s: string) => KG_RE.test(s.trim());

const toMoney = (d: Decimal): Money => d.toDecimalPlaces(2, Dec.ROUND_HALF_UP).toFixed(2);
const toKg = (d: Decimal): Kg => d.toDecimalPlaces(3, Dec.ROUND_HALF_UP).toFixed(3);

/** compare two decimal strings: -1, 0 or 1 */
export const cmp = (a: string, b: string): number => new Dec(a).comparedTo(b);

export const lineTotal = (kg: Kg, price: Money): Money => toMoney(new Dec(kg).times(price));
export const sumMoney = (values: Money[]): Money =>
  toMoney(values.reduce((acc, v) => acc.plus(v), new Dec(0)));
export const subtractMoney = (a: Money, b: Money): Money => toMoney(new Dec(a).minus(b));
export const changeDue = (total: Money, received: Money): Money => toMoney(new Dec(received).minus(total));

export const addKg = (a: Kg, b: Kg): Kg => toKg(new Dec(a).plus(b));
export const subtractKg = (a: Kg, b: Kg): Kg => toKg(new Dec(a).minus(b));
export const sumKg = (values: Kg[]): Kg => toKg(values.reduce((acc, v) => acc.plus(v), new Dec(0)));

/** "1030" -> "₱1,030.00" ; negatives use a real minus sign: "−₱25.00" */
export function formatPHP(amount: Money): string {
  const d = new Dec(amount);
  const [int, frac] = d.abs().toFixed(2, Dec.ROUND_HALF_UP).split(".");
  const withCommas = int.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `${d.isNegative() && !d.isZero() ? "−" : ""}₱${withCommas}.${frac}`;
}

/** "₱350" for whole pesos, "₱350.50" otherwise (used on product cards) */
export function formatPHPShort(amount: Money): string {
  const full = formatPHP(amount);
  return full.endsWith(".00") ? full.slice(0, -3) : full;
}

/** "21" -> "21.00 kg"; "2.505" -> "2.505 kg" (third decimal shown only if used) */
export function formatKg(kg: Kg): string {
  let s = new Dec(kg).toFixed(3, Dec.ROUND_HALF_UP);
  if (s.endsWith("0")) s = s.slice(0, -1);
  return `${s} kg`;
}
