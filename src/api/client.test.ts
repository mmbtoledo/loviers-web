import { beforeEach, describe, expect, it } from "vitest";

// Minimal browser storage for the node test environment.
function memoryStorage(): Storage {
  const m = new Map<string, string>();
  return {
    get length() { return m.size; }, clear: () => m.clear(), key: (i) => [...m.keys()][i] ?? null,
    getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, String(v)), removeItem: (k) => void m.delete(k),
  };
}
Object.assign(globalThis, { localStorage: memoryStorage(), sessionStorage: memoryStorage() });

import { api } from "./client";
import { ApiError, type ProductInput } from "./types";

const stock = async (id: number) => (await api.getProduct(id)).stockKg;
const code = async (p: Promise<unknown>) => p.then(() => "ok", (e) => (e instanceof ApiError ? e.code : "other"));

beforeEach(() => api.resetDemoData());

describe("login", () => {
  it("accepts demo staff and gives one generic failure otherwise", async () => {
    expect((await api.login("Ana.Reyes", "demo1234")).role).toBe("employee");
    expect(await code(api.login("ana.reyes", "wrong"))).toBe("INVALID_CREDENTIALS");
    expect(await code(api.login("nobody", "demo1234"))).toBe("INVALID_CREDENTIALS");
    expect(await code(api.login("benjie.ramos", "demo1234"))).toBe("INVALID_CREDENTIALS"); // inactive
  });
});

describe("sales", () => {
  const figmaSale = [
    { productId: 1, quantityKg: "2.50", unitPrice: "340.00" }, // Pork liempo, bargain
    { productId: 10, quantityKg: "1.00", unitPrice: "180.00" }, // Whole chicken
  ];

  it("completes the Figma cash sale: totals, change and one stock deduction", async () => {
    const sale = await api.createSale({ lines: figmaSale, method: "Cash", amountReceived: "1500.00" }, "Ana Reyes");
    expect(sale.standardTotal).toBe("1055.00");
    expect(sale.finalTotal).toBe("1030.00");
    expect(sale.changeAmount).toBe("470.00");
    expect(sale.status).toBe("Completed");
    expect(await stock(1)).toBe("18.500");
    expect(await stock(10)).toBe("23.000");
  });

  it("numbers sales in order", async () => {
    const a = await api.createSale({ lines: figmaSale, method: "Cash", amountReceived: "2000" }, "Ana");
    const b = await api.createSale({ lines: figmaSale, method: "Cash", amountReceived: "2000" }, "Ana");
    expect(a.saleNo.endsWith("-0048")).toBe(true);
    expect(b.saleNo.endsWith("-0049")).toBe(true);
  });

  it("refuses to oversell, and changes nothing when it refuses", async () => {
    expect(await code(api.createSale({ lines: [{ productId: 1, quantityKg: "25.00", unitPrice: "350.00" }], method: "Cash", amountReceived: "99999" }, "Ana"))).toBe("INSUFFICIENT_STOCK");
    expect(await stock(1)).toBe("21.000");
  });

  it("refuses when the same product is split across lines and together exceeds stock", async () => {
    const lines = [{ productId: 5, quantityKg: "3.00", unitPrice: "310.00" }, { productId: 5, quantityKg: "2.00", unitPrice: "310.00" }];
    expect(await code(api.createSale({ lines, method: "Cash", amountReceived: "9999" }, "Ana"))).toBe("INSUFFICIENT_STOCK"); // only 4.20 kg
  });

  it("rejects short cash", async () => {
    expect(await code(api.createSale({ lines: figmaSale, method: "Cash", amountReceived: "1000.00" }, "Ana"))).toBe("INSUFFICIENT_PAYMENT");
    expect(await stock(1)).toBe("21.000");
  });

  it("GCash saved as pending does not deduct stock; verified does", async () => {
    const pending = await api.createSale({ lines: figmaSale, method: "GCash", gcashRef: "1000268845123", verification: "Pending" }, "Ana");
    expect(pending.status).toBe("Pending verification");
    expect(await stock(1)).toBe("21.000");
    const verified = await api.createSale({ lines: figmaSale, method: "GCash", gcashRef: "1000268845124", verification: "Verified" }, "Ana");
    expect(verified.status).toBe("Completed");
    expect(await stock(1)).toBe("18.500");
  });

  it("requires a sensible GCash reference", async () => {
    expect(await code(api.createSale({ lines: figmaSale, method: "GCash", gcashRef: "12", verification: "Pending" }, "Ana"))).toBe("INVALID_REFERENCE");
  });

  it("does not trust the browser: it ignores any total and recomputes from kilos and prices", async () => {
    const sale = await api.createSale({ lines: [{ productId: 3, quantityKg: "1.005", unitPrice: "1.00" }], method: "Cash", amountReceived: "5" }, "Ana");
    expect(sale.finalTotal).toBe("1.01"); // half-up, not the float result 1.00
  });
});

describe("products", () => {
  const base: ProductInput = {
    name: "Pork belly", sku: "PK-050", category: "Pork", pricePerKg: "380.00", costPerKg: "280.00",
    lowStockKg: "5.00", description: "", active: true,
  };

  it("blocks duplicate names (any letter case) and duplicate SKUs", async () => {
    expect(await code(api.createProduct({ ...base, name: "pork LIEMPO" }))).toBe("DUPLICATE_NAME");
    expect(await code(api.createProduct({ ...base, sku: "pk-001" }))).toBe("DUPLICATE_SKU");
  });

  it("creates a product with zero stock (stock only arrives via deliveries)", async () => {
    const p = await api.createProduct(base);
    expect(p.stockKg).toBe("0.000");
  });

  it("validates price shape", async () => {
    expect(await code(api.createProduct({ ...base, pricePerKg: "abc" }))).toBe("INVALID");
    expect(await code(api.createProduct({ ...base, pricePerKg: "380.505" }))).toBe("INVALID");
  });

  it("only deletes unused products", async () => {
    await api.createSale({ lines: [{ productId: 7, quantityKg: "1", unitPrice: "180" }], method: "Cash", amountReceived: "200" }, "Ana").catch(() => undefined);
    const fresh = await api.createProduct({ ...base, name: "Temp item", sku: "TMP-1" });
    await api.deleteProduct(fresh.id);
    expect(await code(api.getProduct(fresh.id))).toBe("NOT_FOUND");
    await api.createSale({ lines: [{ productId: 2, quantityKg: "1", unitPrice: "320" }], method: "Cash", amountReceived: "320" }, "Ana");
    expect(await code(api.deleteProduct(2))).toBe("IN_USE");
  });
});
