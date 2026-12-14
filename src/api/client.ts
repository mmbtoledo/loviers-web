import {
  changeDue, cmp, formatKg, isKg, isMoney, lineTotal, subtractKg, sumKg, sumMoney,
} from "@/lib/money";
import type { Role } from "@/lib/roles";
import { seed, type Db } from "./seed";
import {
  ApiError, type Account, type NewSaleInput, type Product, type ProductInput, type Sale, type SaleItem, type Session,
} from "./types";

const DB_KEY = "lm_mock_db_v1";
const SESSION_KEY = "lm_mock_session_v1";
const DEMO_PASSWORD = "demo1234"; // DEV ONLY. The real login is checked by the server against a bcrypt hash.

const delay = (ms = 120) => new Promise((r) => setTimeout(r, ms));

function loadDb(): Db {
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (raw) return JSON.parse(raw) as Db;
  } catch { /* fall through to a fresh seed */ }
  return seed();
}
function saveDb(db: Db) {
  try { localStorage.setItem(DB_KEY, JSON.stringify(db)); } catch { /* storage unavailable */ }
}

const saleNoFor = (seq: number) => `SALE-${new Date().getFullYear()}-${String(seq).padStart(4, "0")}`;

function validateProduct(input: ProductInput, db: Db, selfId?: number) {
  const name = input.name.trim();
  const errors: Record<string, string> = {};
  if (!name) errors.name = "Enter a product name.";
  if (!input.sku.trim()) errors.sku = "Enter a SKU.";
  if (!isMoney(input.pricePerKg) || cmp(input.pricePerKg, "0") <= 0) errors.pricePerKg = "Enter a price like 350.00.";
  if (input.costPerKg && !isMoney(input.costPerKg)) errors.costPerKg = "Enter an amount like 280.00.";
  if (!isKg(input.lowStockKg)) errors.lowStockKg = "Enter kilos like 5.00.";
  if (Object.keys(errors).length) throw new ApiError("INVALID", "Please fix the highlighted fields.", errors);

  const same = db.products.find((x) => x.id !== selfId && x.name.trim().toLowerCase() === name.toLowerCase());
  if (same) throw new ApiError("DUPLICATE_NAME", `“${same.name}” already exists as ${same.sku}.`, { name: "This name is already in use.", sku: same.sku });
  const sameSku = db.products.find((x) => x.id !== selfId && x.sku.trim().toLowerCase() === input.sku.trim().toLowerCase());
  if (sameSku) throw new ApiError("DUPLICATE_SKU", "This SKU is already in use.", { sku: "This SKU is already in use." });
}

export const api = {
  // ---- session (mock: the real one is a signed, httpOnly cookie issued by the server)
  getSession(): Session | null {
    try { return JSON.parse(sessionStorage.getItem(SESSION_KEY) ?? "null") as Session | null; } catch { return null; }
  },
  async login(username: string, password: string): Promise<Session> {
    await delay();
    const db = loadDb();
    const acc = db.accounts.find((a) => a.username === username.trim().toLowerCase());
    // One generic message on purpose: never reveal which part was wrong.
    if (!acc || !acc.active || password !== DEMO_PASSWORD) throw new ApiError("INVALID_CREDENTIALS", "Username or password is incorrect");
    const session: Session = { name: acc.fullName, username: acc.username, role: acc.role as Role };
    try { sessionStorage.setItem(SESSION_KEY, JSON.stringify(session)); } catch { /* ignore */ }
    return session;
  },
  logout() { try { sessionStorage.removeItem(SESSION_KEY); } catch { /* ignore */ } },
  resetDemoData() { try { localStorage.removeItem(DB_KEY); } catch { /* ignore */ } },

  // ---- accounts
  async listAccounts(): Promise<Account[]> { await delay(); return loadDb().accounts; },

  // ---- products
  async listProducts(): Promise<Product[]> { await delay(); return loadDb().products; },
  async getProduct(id: number): Promise<Product> {
    await delay();
    const p = loadDb().products.find((x) => x.id === id);
    if (!p) throw new ApiError("NOT_FOUND", "Product not found.");
    return p;
  },
  async createProduct(input: ProductInput): Promise<Product> {
    await delay();
    const db = loadDb();
    validateProduct(input, db);
    // Stock is NOT set here: the Figma says stock comes only from supplier deliveries.
    const product: Product = { ...input, name: input.name.trim(), sku: input.sku.trim().toUpperCase(), id: db.nextProductId++, stockKg: "0.000" };
    db.products.push(product);
    saveDb(db);
    return product;
  },
  async updateProduct(id: number, input: ProductInput): Promise<Product> {
    await delay();
    const db = loadDb();
    const idx = db.products.findIndex((x) => x.id === id);
    if (idx < 0) throw new ApiError("NOT_FOUND", "Product not found.");
    validateProduct(input, db, id);
    db.products[idx] = { ...db.products[idx], ...input, name: input.name.trim(), sku: input.sku.trim().toUpperCase() };
    saveDb(db);
    return db.products[idx];
  },
  async deleteProduct(id: number): Promise<void> {
    await delay();
    const db = loadDb();
    if (db.sales.some((s) => s.items.some((i) => i.productId === id)))
      throw new ApiError("IN_USE", "This product is linked to sales, so it can only be made inactive.");
    db.products = db.products.filter((x) => x.id !== id);
    saveDb(db);
  },

  // ---- sales
  nextSaleNo(): string { return saleNoFor(loadDb().nextSaleSeq); },

  /**
   * Records a sale. In the real backend this is ONE database transaction
   * (sale + items + payment + stock deduction commit together or not at all, NFR-05).
   * Here that is mirrored by building everything first and calling saveDb once at the end.
   */
  async createSale(input: NewSaleInput, cashier: string): Promise<Sale> {
    await delay(200);
    const db = loadDb();
    if (!input.lines.length) throw new ApiError("EMPTY_SALE", "Add at least one item.");

    const items: SaleItem[] = input.lines.map((l) => {
      const product = db.products.find((x) => x.id === l.productId && x.active);
      if (!product) throw new ApiError("NOT_FOUND", "A product in this sale is no longer available.");
      if (!isKg(l.quantityKg) || cmp(l.quantityKg, "0") <= 0) throw new ApiError("INVALID", `Check the weight for ${product.name}.`);
      if (!isMoney(l.unitPrice) || cmp(l.unitPrice, "0") <= 0) throw new ApiError("INVALID", `Check the price for ${product.name}.`);
      return {
        productId: product.id, name: product.name, quantityKg: l.quantityKg,
        standardPrice: product.pricePerKg, unitPrice: l.unitPrice, lineTotal: lineTotal(l.quantityKg, l.unitPrice),
      };
    });
    const standardTotal = sumMoney(items.map((i) => lineTotal(i.quantityKg, i.standardPrice)));
    const finalTotal = sumMoney(items.map((i) => i.lineTotal));

    const completes = input.method === "Cash" || input.verification === "Verified";
    if (completes) {
      for (const productId of new Set(items.map((i) => i.productId))) {
        const product = db.products.find((x) => x.id === productId)!;
        const wanted = sumKg(items.filter((i) => i.productId === productId).map((i) => i.quantityKg));
        if (cmp(wanted, product.stockKg) > 0)
          throw new ApiError("INSUFFICIENT_STOCK", `Only ${formatKg(product.stockKg)} of ${product.name} available.`);
      }
    }

    const sale: Sale = {
      id: db.nextSaleSeq, saleNo: saleNoFor(db.nextSaleSeq), createdAt: new Date().toISOString(), cashier,
      items, standardTotal, finalTotal, method: input.method,
      status: completes ? "Completed" : "Pending verification",
    };
    if (input.method === "Cash") {
      if (!input.amountReceived || !isMoney(input.amountReceived) || cmp(input.amountReceived, finalTotal) < 0)
        throw new ApiError("INSUFFICIENT_PAYMENT", "The cash received is less than the total due.");
      sale.amountReceived = input.amountReceived;
      sale.changeAmount = changeDue(finalTotal, input.amountReceived);
    } else {
      if (!input.gcashRef || !/^[A-Za-z0-9]{6,30}$/.test(input.gcashRef))
        throw new ApiError("INVALID_REFERENCE", "Enter the GCash reference number (6–30 letters or digits).");
      sale.gcashRef = input.gcashRef;
      sale.verification = input.verification === "Verified" ? "Verified" : "Pending";
    }

    if (completes) {
      for (const it of items) {
        const product = db.products.find((x) => x.id === it.productId)!;
        product.stockKg = subtractKg(product.stockKg, it.quantityKg);
      }
    }
    db.sales.push(sale);
    db.nextSaleSeq += 1;
    saveDb(db); // single write = all or nothing
    return sale;
  },
};

