import type { Account, Product, Sale } from "./types";

const p = (
  id: number, sku: string, name: string, category: Product["category"],
  pricePerKg: string, stockKg: string, extra: Partial<Product> = {},
): Product => ({
  id, sku, name, category, pricePerKg, stockKg,
  costPerKg: "0.00", lowStockKg: "5.000", description: "", active: true, ...extra,
});

export interface Db { products: Product[]; accounts: Account[]; sales: Sale[]; nextSaleSeq: number; nextProductId: number }

export function seed(): Db {
  return {
    products: [
      p(1, "PK-001", "Pork liempo", "Pork", "350.00", "21.000", { costPerKg: "280.00", description: "Fresh pork cut. Weigh at the counter before checkout." }),
      p(2, "PK-002", "Pork kasim", "Pork", "320.00", "32.500"),
      p(3, "PK-003", "Pork pigue", "Pork", "330.00", "18.000"),
      p(4, "PK-004", "Pork chop", "Pork", "340.00", "12.750"),
      p(5, "PK-005", "Pork ribs", "Pork", "310.00", "4.200"),
      p(6, "PK-006", "Pork liver", "Pork", "240.00", "6.800"),
      p(7, "PK-007", "Pork fat", "Pork", "180.00", "0.000", { active: false }),
      p(8, "BF-001", "Beef brisket", "Beef", "460.00", "14.000"),
      p(9, "BF-002", "Beef ribs", "Beef", "520.00", "3.800"),
      p(10, "CH-001", "Whole chicken", "Chicken", "180.00", "24.000"),
      p(11, "CH-002", "Chicken liver", "Chicken", "150.00", "4.000"),
      p(12, "PM-001", "Pork longganisa", "Processed Meat", "280.00", "10.500"),
      p(13, "PM-002", "Bacon strips", "Processed Meat", "400.00", "3.000"),
    ],
    accounts: [
      { id: 1, fullName: "Ana Reyes", username: "ana.reyes", role: "employee", active: true, lastSignIn: "26 Oct · 06:58 AM" },
      { id: 2, fullName: "Miguel Santos", username: "miguel.santos", role: "admin", active: true, lastSignIn: "26 Oct · 06:45 AM" },
      { id: 3, fullName: "Lovier Cruz", username: "lovier.cruz", role: "super-admin", active: true, lastSignIn: "26 Oct · 06:40 AM" },
      { id: 4, fullName: "Paolo Dizon", username: "paolo.dizon", role: "employee", active: true, lastSignIn: "25 Oct · 07:00 AM" },
      { id: 5, fullName: "Rose Mendoza", username: "rose.mendoza", role: "employee", active: true, lastSignIn: "25 Oct · 01:00 PM" },
      { id: 6, fullName: "Benjie Ramos", username: "benjie.ramos", role: "employee", active: false, lastSignIn: "12 Oct · 06:50 AM" },
    ],
    sales: [],
    nextSaleSeq: 48,
    nextProductId: 14,
  };
}
