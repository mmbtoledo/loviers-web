import { useCallback, useEffect, useMemo, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { api } from "@/api/client";
import { CATEGORIES, type Category, type PaymentMethod, type Product, type Sale } from "@/api/types";
import { PageHeading } from "@/components/layout/AppShell";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Notice } from "@/components/ui/Notice";
import { SearchBox } from "@/components/ui/SearchBox";
import { TextField } from "@/components/ui/Field";
import { addKg, cmp, formatKg, formatPHP, formatPHPShort, isKg, isMoney, lineTotal, subtractMoney, sumMoney } from "@/lib/money";
import { CheckoutDialog } from "./CheckoutDialog";
import { ReceiptPaper } from "./Receipt";

// Prices and weights stay as STRINGS the whole way (see lib/money.ts).
interface Line { productId: number; name: string; standardPrice: string; availableKg: string; kg: string; price: string }

export default function Pos() {
  const [products, setProducts] = useState<Product[]>([]);
  const [category, setCategory] = useState<Category>("Pork");
  const [query, setQuery] = useState("");
  const [lines, setLines] = useState<Line[]>([]);
  const [checkout, setCheckout] = useState<PaymentMethod | null>(null);
  const [result, setResult] = useState<Sale | null>(null);
  const [receiptOpen, setReceiptOpen] = useState(false);
  const [saleNo, setSaleNo] = useState(() => api.nextSaleNo());

  const refresh = useCallback(() => { api.listProducts().then(setProducts); setSaleNo(api.nextSaleNo()); }, []);
  useEffect(refresh, [refresh]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter((p) => p.active && (q ? p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q) : p.category === category));
  }, [products, category, query]);

  const resetSale = () => { setLines([]); setResult(null); setReceiptOpen(false); setCheckout(null); refresh(); };

  function addProduct(p: Product) {
    if (cmp(p.stockKg, "0") <= 0) return;
    if (result) { setResult(null); setReceiptOpen(false); }
    setLines((prev) => {
      const base = result ? [] : prev;
      const existing = base.find((l) => l.productId === p.id);
      if (existing) return base.map((l) => (l.productId === p.id && isKg(l.kg) ? { ...l, kg: addKg(l.kg, "1") } : l));
      return [...base, { productId: p.id, name: p.name, standardPrice: p.pricePerKg, availableKg: p.stockKg, kg: "1.00", price: p.pricePerKg }];
    });
  }
  const patch = (id: number, change: Partial<Line>) => setLines((ls) => ls.map((l) => (l.productId === id ? { ...l, ...change } : l)));

  const views = lines.map((l) => {
    const kgError = !isKg(l.kg) ? "Enter kilos (up to 3 decimals)" : cmp(l.kg, "0") <= 0 ? "Must be above 0" : cmp(l.kg, l.availableKg) > 0 ? `Only ${formatKg(l.availableKg)} available` : undefined;
    const priceError = !isMoney(l.price) || cmp(l.price, "0") <= 0 ? "Enter a price" : undefined;
    const kgValid = isKg(l.kg), priceValid = isMoney(l.price);
    return {
      l, kgError, priceError,
      total: kgValid && priceValid ? lineTotal(l.kg, l.price) : "0.00",
      standard: kgValid ? lineTotal(l.kg, l.standardPrice) : "0.00",
    };
  });
  const total = sumMoney(views.map((v) => v.total));
  const standard = sumMoney(views.map((v) => v.standard));
  const adjustment = subtractMoney(total, standard);
  const ready = lines.length > 0 && views.every((v) => !v.kgError && !v.priceError) && cmp(total, "0") > 0 && !result;

  const completed = result?.status === "Completed";
  const apiLines = lines.map((l) => ({ productId: l.productId, quantityKg: l.kg, unitPrice: l.price }));

  return (
    <div className="flex flex-col gap-6">
      <PageHeading title="Point of sale" subtitle="Weigh, adjust and check out. A clear record for every sale."
        action={<Button variant="secondary" onClick={resetSale}>New sale</Button>} />

      <div className="flex flex-col items-start gap-6 xl:flex-row">
        {/* Catalog */}
        <div className="flex w-full min-w-0 flex-1 flex-col gap-[18px]">
          <div role="tablist" aria-label="Categories" className="flex flex-wrap gap-x-9 gap-y-2 rounded-lg bg-sunken px-[18px] py-[13px] text-xs text-muted">
            {CATEGORIES.map((c) => {
              const active = c === category && !query;
              return (
                <button key={c} role="tab" aria-selected={active} type="button" onClick={() => { setCategory(c); setQuery(""); }}
                  className={active ? "font-bold text-brand" : "hover:text-ink"}>{active && "●  "}{c}</button>
              );
            })}
          </div>
          <div className="flex"><SearchBox value={query} onChange={setQuery} placeholder="Search product name or SKU…" /></div>

          <div className="grid gap-4 sm:grid-cols-2">
            {visible.map((p) => {
              const out = cmp(p.stockKg, "0") <= 0;
              const low = !out && cmp(p.stockKg, p.lowStockKg) <= 0;
              return (
                <button key={p.id} type="button" disabled={out} onClick={() => addProduct(p)} aria-label={`Add ${p.name} to the sale`}
                  className="flex flex-col items-start rounded-[10px] border border-line bg-surface p-5 text-left transition-colors hover:border-brand focus-visible:outline-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-50">
                  <p><span className="text-[10px] text-muted">{p.sku}&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</span>
                    <span className={`text-[11px] font-semibold ${out ? "text-danger" : low ? "text-warning" : "text-success"}`}>{out ? "Out of stock" : `${formatKg(p.stockKg)} available`}</span></p>
                  <p className="text-base font-semibold leading-[1.8]">{p.name}</p>
                  <p className="flex w-full items-baseline justify-between"><span><span className="text-xl font-semibold">{formatPHPShort(p.pricePerKg)}</span><span className="text-[11px] text-muted"> / kg</span></span><Plus size={16} className="text-brand" aria-hidden /></p>
                </button>
              );
            })}
            {!visible.length && <p className="col-span-full py-8 text-center text-sm text-muted">No products found.</p>}
          </div>
          <div className="flex justify-between text-[11px] text-muted"><p>{visible.length} products · Available weights shown in kg</p><p>Prices may be adjusted in cart</p></div>
        </div>

        {/* Current sale */}
        <aside aria-label="Current sale" className="flex w-full shrink-0 flex-col gap-5 rounded-xl border border-line bg-surface p-6 xl:w-[374px]">
          <div>
            <p className="text-base font-semibold leading-[1.6]">{result ? (completed ? "Completed sale" : "Saved sale") : "Current sale"}
              {!result && lines.length > 0 && <button type="button" onClick={() => setLines([])} className="ml-5 text-[11px] font-semibold text-brand hover:underline">Clear</button>}</p>
            <p className="text-[11px] leading-[1.6] text-muted">Walk-in customer · {(result ? result.items.length : lines.length)} item{(result ? result.items.length : lines.length) === 1 ? "" : "s"}</p>
          </div>
          <div><Badge tone={result ? (completed ? "success" : "warning") : "neutral"}>{result ? `${result.saleNo} · ${result.status}` : `${saleNo} · Open`}</Badge></div>

          {!result && !lines.length && <p className="text-xs text-muted">No items yet. Tap a product to add it to the sale.</p>}

          {!result && views.map(({ l, kgError, priceError, total: t }, i) => {
            const adjusted = isMoney(l.price) && cmp(l.price, l.standardPrice) !== 0; // check the text is a number BEFORE comparing
            return (
              <div key={l.productId} className={`flex flex-col gap-[11px] ${i > 0 ? "border-t border-line pt-4" : ""}`}>
                <div className="flex items-start justify-between">
                  <p className="text-sm font-semibold">{l.name}</p>
                  <button type="button" aria-label={`Remove ${l.name}`} onClick={() => setLines((ls) => ls.filter((x) => x.productId !== l.productId))} className="text-muted hover:text-danger"><Trash2 size={15} /></button>
                </div>
                <div className="flex gap-2.5">
                  <TextField label="Weight (kg)" inputMode="decimal" value={l.kg} error={kgError} onChange={(e) => patch(l.productId, { kg: e.target.value })} className="min-w-0 flex-1" />
                  <TextField label="Price / kg (₱)" inputMode="decimal" value={l.price} error={priceError} onChange={(e) => patch(l.productId, { price: e.target.value })} className="min-w-0 flex-1" />
                </div>
                <div className="flex items-start justify-between">
                  <p className={`text-[10px] ${adjusted ? "text-brand" : "text-muted"}`}>
                    {adjusted ? `${cmp(l.price, l.standardPrice) < 0 ? "Bargain" : "Adjusted"} · ${formatPHPShort(l.standardPrice)} → ${formatPHPShort(l.price)}/kg` : "Standard price"}
                  </p>
                  <p className="text-sm font-semibold">{formatPHP(t)}</p>
                </div>
              </div>
            );
          })}

          {result && result.items.map((i) => (
            <div key={i.productId} className="text-[13px]"><p>{i.name}</p>
              <p>{formatKg(i.quantityKg)} × {formatPHP(i.unitPrice)} = {formatPHP(i.lineTotal)}</p>
              {cmp(i.unitPrice, i.standardPrice) !== 0 && <p>Bargain price · Standard {formatPHPShort(i.standardPrice)}/kg</p>}
            </div>
          ))}

          {(lines.length > 0 || result) && (
            <div className="font-mono text-[11px] leading-[34px]">
              <div className="flex justify-between"><span>Standard subtotal</span><span>{formatPHP(result ? result.standardTotal : standard)}</span></div>
              <div className="flex justify-between"><span>Bargain adjustment</span><span>{formatPHP(result ? subtractMoney(result.finalTotal, result.standardTotal) : adjustment)}</span></div>
              <div className="flex justify-between font-semibold"><span>Total due</span><span>{formatPHP(result ? result.finalTotal : total)}</span></div>
            </div>
          )}

          {result ? (
            <>
              {completed ? <Button onClick={() => setReceiptOpen(true)}>View receipt</Button>
                : <Notice tone="warning" title="Waiting for GCash verification">Stock has not been deducted. Complete this sale once the payment is verified.</Notice>}
              <p className="text-[11px] text-muted">{completed ? "Stock deduction recorded once." : "Saved as pending · stock unchanged."}</p>
            </>
          ) : (
            <div className="flex flex-col gap-2.5">
              <Button disabled={!ready} onClick={() => setCheckout("Cash")}>Cash checkout</Button>
              <Button variant="secondary" disabled={!ready} onClick={() => setCheckout("GCash")}>GCash checkout</Button>
              <p className="text-[10px] text-muted">Stock is deducted only when this sale is completed. GCash verification is manual.</p>
            </div>
          )}
        </aside>
      </div>

      {checkout && (
        <CheckoutDialog method={checkout} saleNo={saleNo} total={total} lines={apiLines} onClose={() => setCheckout(null)}
          onDone={(sale) => { setCheckout(null); setResult(sale); setReceiptOpen(sale.status === "Completed"); refresh(); }} />
      )}
      {result && receiptOpen && (
        <Modal title="Receipt preview" subtitle={`Completed ${result.method === "Cash" ? "cash" : "GCash"} sale · ${result.saleNo}`} width={520} onClose={() => setReceiptOpen(false)}
          actions={<><Button variant="secondary" onClick={() => setReceiptOpen(false)}>Go back</Button><Button onClick={() => window.print()}>Print receipt</Button></>}>
          <ReceiptPaper sale={result} />
        </Modal>
      )}
    </div>
  );
}
