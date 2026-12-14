import type { Kg, Money } from "@/lib/money";
import type { Role } from "@/lib/roles";

export const CATEGORIES = ["Pork", "Beef", "Chicken", "Processed Meat"] as const;
export type Category = (typeof CATEGORIES)[number];

export interface Session { name: string; username: string; role: Role }

export interface Account {
  id: number; fullName: string; username: string; role: Role; active: boolean; lastSignIn: string;
}

export interface Product {
  id: number; sku: string; name: string; category: Category;
  pricePerKg: Money; stockKg: Kg; costPerKg: Money; lowStockKg: Kg;
  description: string; active: boolean;
}
export type ProductInput = Omit<Product, "id" | "stockKg">;

export interface SaleItem {
  productId: number; name: string; quantityKg: Kg;
  standardPrice: Money; unitPrice: Money; lineTotal: Money;
}
export type PaymentMethod = "Cash" | "GCash";
export type SaleStatus = "Completed" | "Pending verification";

export interface Sale {
  id: number; saleNo: string; createdAt: string; cashier: string;
  items: SaleItem[]; standardTotal: Money; finalTotal: Money;
  method: PaymentMethod; amountReceived?: Money; changeAmount?: Money;
  gcashRef?: string; verification?: "Pending" | "Verified"; status: SaleStatus;
}

export interface NewSaleInput {
  lines: { productId: number; quantityKg: Kg; unitPrice: Money }[];
  method: PaymentMethod;
  amountReceived?: Money;
  gcashRef?: string;
  verification?: "Pending" | "Verified";
}

export type ErrorCode =
  | "INVALID_CREDENTIALS" | "DUPLICATE_NAME" | "DUPLICATE_SKU" | "IN_USE" | "NOT_FOUND"
  | "INVALID" | "INSUFFICIENT_STOCK" | "INSUFFICIENT_PAYMENT" | "INVALID_REFERENCE" | "EMPTY_SALE";

export class ApiError extends Error {
  constructor(public code: ErrorCode, message: string, public detail?: Record<string, string>) {
    super(message);
  }
}
