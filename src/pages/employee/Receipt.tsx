import type { Sale } from "@/api/types";
import { formatDateTime } from "@/lib/date";
import { formatKg, formatPHP, formatPHPShort, cmp, subtractMoney } from "@/lib/money";
import { SHOP } from "@/lib/shop";

function Row({ left, right, bold }: { left: string; right: string; bold?: boolean }) {
  return <div className={`flex justify-between gap-4 py-1.5 ${bold ? "font-semibold" : ""}`}><span>{left}</span><span className="whitespace-nowrap">{right}</span></div>;
}

/** The receipt exactly as it prints (80 mm roll). Wrapped in .print-area so only this is printed. */
export function ReceiptPaper({ sale }: { sale: Sale }) {
  const savings = subtractMoney(sale.standardTotal, sale.finalTotal);
  const paid = sale.method === "Cash"
    ? "Paid in cash"
    : `GCash · Ref ${sale.gcashRef} · ${sale.verification === "Verified" ? "Verified" : "Pending verification"}`;
  return (
    <div className="print-area flex flex-col gap-[18px] border border-line bg-white p-[25px]">
      <div className="flex flex-col items-center gap-1 text-center">
        <p className="font-serif text-[25px] text-ink">{SHOP.name}</p>
        <p className="text-[10px] text-muted">{SHOP.city} · Sales receipt</p>
        <p className="text-[10px] text-muted">{formatDateTime(sale.createdAt)} · {sale.cashier}</p>
      </div>
      <div className="font-mono text-[11px]">
        {sale.items.map((i) => (
          <Row key={i.productId} left={`${i.name} · ${formatKg(i.quantityKg)} × ${formatPHPShort(i.unitPrice)}`} right={formatPHP(i.lineTotal)} />
        ))}
        {cmp(savings, "0") > 0 && <Row left="Bargain savings (included)" right={formatPHP(savings)} />}
        <Row bold left="Total" right={formatPHP(sale.finalTotal)} />
        {sale.method === "Cash" && sale.amountReceived && sale.changeAmount && (
          <><Row left="Cash received" right={formatPHP(sale.amountReceived)} /><Row left="Change" right={formatPHP(sale.changeAmount)} /></>
        )}
      </div>
      <div className="text-[10px] text-muted">
        <p>{sale.saleNo} · {paid}</p>
        <p>Thank you. Please check your items before leaving.</p>
      </div>
    </div>
  );
}
