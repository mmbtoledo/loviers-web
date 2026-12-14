import { SHOP } from "./shop";

export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  const date = new Intl.DateTimeFormat("en-PH", { day: "numeric", month: "short", year: "numeric", timeZone: SHOP.timeZone }).format(d);
  const time = new Intl.DateTimeFormat("en-PH", { hour: "2-digit", minute: "2-digit", hour12: true, timeZone: SHOP.timeZone })
    .format(d)
    .toUpperCase();
  return `${date} · ${time}`;
}
