import { Link } from "react-router-dom";
import { useAuth } from "@/auth/AuthContext";
import { PageHeading } from "@/components/layout/AppShell";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { formatKg, formatPHP, subtractMoney } from "@/lib/money";

// Sample numbers copied from the Figma. They will come from the reports API later.
const monthly = [
  { month: "May", sales: 392, expenses: 118 }, { month: "Jun", sales: 418, expenses: 124 },
  { month: "Jul", sales: 436, expenses: 119 }, { month: "Aug", sales: 451, expenses: 127 },
  { month: "Sep", sales: 448.6, expenses: 131 }, { month: "Oct", sales: 486.25, expenses: 134.8 },
];
const topProducts = [
  { name: "Pork liempo", kg: "286.500" }, { name: "Whole chicken", kg: "241.000" },
  { name: "Pork kasim", kg: "198.250" }, { name: "Beef brisket", kg: "142.000" },
];
const lowStock = [
  { product: "Pork ribs", category: "Pork", available: "4.200", reorder: "5.000" },
  { product: "Beef ribs", category: "Beef", available: "3.800", reorder: "5.000" },
  { product: "Chicken liver", category: "Chicken", available: "4.000", reorder: "5.000" },
  { product: "Bacon strips", category: "Processed Meat", available: "3.000", reorder: "5.000" },
];
const today = { date: "26 October 2026", sales: "18450.00", expenses: "4850.00", transactions: "48", kg: "62.500", pendingGcash: 2 };

function Metric({ label, value, note, good }: { label: string; value: string; note: string; good?: boolean }) {
  return (
    <Card className="min-w-[200px] flex-1 p-[21px]">
      <p className="text-xs leading-[1.7] text-muted">{label}</p>
      <p className="text-[29px] font-semibold leading-[1.7]">{value}</p>
      <p className={`text-[11px] leading-[1.7] ${good ? "text-success" : "text-muted"}`}>{note}</p>
    </Card>
  );
}

function SalesChart() {
  // Numbers here only set bar HEIGHTS (a picture), never money that is stored or totalled.
  const max = Math.max(...monthly.flatMap((m) => [m.sales, m.expenses]));
  return (
    <div className="flex flex-col gap-4">
      <p className="text-[10px] text-muted"><span className="text-brand">● Sales</span><span className="ml-5 text-bar-expense">● Expenses</span><span className="ml-5">PHP · thousands</span></p>
      <div role="img" aria-label="Sales and expenses, May to October" className="flex h-[200px] items-end gap-3 pb-6">
        {monthly.map((m) => (
          <div key={m.month} className="relative flex h-full flex-1 items-end justify-center gap-2">
            <div className="w-[14%] min-w-3 rounded-[1px] bg-brand" style={{ height: `${(m.sales / max) * 85}%` }} title={`${m.month} sales ₱${m.sales}k`} />
            <div className="w-[10%] min-w-2.5 rounded-[1px] bg-bar-expense" style={{ height: `${(m.expenses / max) * 85}%` }} title={`${m.month} expenses ₱${m.expenses}k`} />
            <span className="absolute -bottom-6 font-mono text-[10px] text-muted">{m.month}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { session } = useAuth();
  const first = session?.name.split(" ")[0] ?? "";
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  const sales = "486250.00", expenses = "134800.00";
  // NOTE: the Figma defines profit as "sales minus expenses". The documentation (FR-30) also subtracts
  // delivery costs and losses. Keep the Figma version until the team decides.
  const profit = subtractMoney(sales, expenses);
  const todayProfit = subtractMoney(today.sales, today.expenses);
  const maxKg = Number(topProducts[0].kg);

  return (
    <div className="flex flex-col gap-6">
      <PageHeading title="A clear view of your store" subtitle={`${greeting}, ${first}. Here’s how Lovier’s is doing this month.`}
        action={<Button variant="secondary">October 2026 ▾</Button>} />

      <section aria-label="Store performance" className="flex flex-wrap gap-4">
        <Metric label="Monthly sales" value={formatPHP(sales).replace(".00", "")} note="+8.4% vs September" good />
        <Metric label="Monthly expenses" value={formatPHP(expenses).replace(".00", "")} note="Recorded operating expenses" />
        <Metric label="Monthly profit" value={formatPHP(profit).replace(".00", "")} note="Sales minus expenses" good />
        <Metric label="Available stock" value="284.75 kg" note="24 products · 4 low-stock alerts" />
      </section>

      <section className="grid gap-6 xl:grid-cols-[minmax(0,702fr)_minmax(0,378fr)]">
        <Card className="flex flex-col gap-5">
          <CardHeader title="Monthly sales & expenses" subtitle="May–October 2026 · October month to date" action={{ label: "View reports", to: "/admin/reports" }} />
          <SalesChart />
          <div className="flex items-start justify-between"><p className="text-[11px] text-muted">October sales · {formatPHP(sales)}</p><Badge tone="success">+8.4% month on month</Badge></div>
        </Card>
        <Card className="flex flex-col gap-5">
          <CardHeader title="Top-selling products" subtitle="October · by weight sold" action={{ label: "View all", to: "/admin/products" }} />
          <ul className="flex flex-col gap-[21px]">
            {topProducts.map((p) => (
              <li key={p.name} className="flex flex-col gap-2">
                <div className="flex justify-between"><span className="text-xs font-semibold">{p.name}</span><span className="text-[11px] text-muted">{formatKg(p.kg)}</span></div>
                <div className="h-1.5 rounded-[3px] bg-sunken"><div className="h-1.5 rounded-[3px] bg-brand" style={{ width: `${(Number(p.kg) / maxKg) * 85}%` }} /></div>
              </li>
            ))}
          </ul>
        </Card>
      </section>

      <section className="grid gap-6 xl:grid-cols-[minmax(0,702fr)_minmax(0,378fr)]">
        <div className="flex flex-col gap-3.5">
          <div className="flex items-start justify-between"><h2 className="text-base font-semibold">Low-stock alerts</h2><Badge tone="warning">{lowStock.length} products need attention</Badge></div>
          <div className="overflow-hidden rounded-xl border border-line bg-surface">
            <div className="overflow-x-auto">
              <table className="w-full font-mono text-xs">
                <thead className="bg-sunken text-left text-muted"><tr className="h-[49px]">
                  {["PRODUCT", "CATEGORY", "AVAILABLE", "REORDER AT"].map((h) => <th key={h} scope="col" className="px-[18px] font-semibold">{h}</th>)}
                  <th scope="col" className="px-[18px]"><span className="sr-only">Action</span></th>
                </tr></thead>
                <tbody>{lowStock.map((r) => (
                  <tr key={r.product} className="h-[49px]">
                    <td className="px-[18px]">{r.product}</td><td className="px-[18px]">{r.category}</td>
                    <td className="px-[18px]">{formatKg(r.available)}</td><td className="px-[18px]">{formatKg(r.reorder)}</td>
                    <td className="whitespace-nowrap px-[18px]"><Link to="/admin/inventory" className="hover:text-brand hover:underline">View stock →</Link></td>
                  </tr>))}</tbody>
              </table>
            </div>
            <p className="px-[18px] py-[15px] text-[11px] text-muted">4 of 24 products below reorder level</p>
          </div>
        </div>
        <Card className="flex flex-col gap-5 self-start">
          <CardHeader title="Today at the counter" subtitle={today.date} />
          <dl className="flex flex-col gap-[15px] text-xs">
            {[["Sales", formatPHP(today.sales)], ["Transactions", today.transactions], ["Kilos sold", formatKg(today.kg)], ["Expenses", formatPHP(today.expenses)]].map(([k, v]) => (
              <div key={k} className="flex justify-between"><dt className="text-muted">{k}</dt><dd className="text-[13px] font-semibold">{v}</dd></div>))}
          </dl>
          <div className="rounded-lg bg-success-bg p-[13px] text-xs text-success"><p>{formatPHP(todayProfit)} profit today</p><p>{formatPHP(today.sales).replace(".00", "")} sales − {formatPHP(today.expenses).replace(".00", "")} expenses</p></div>
          <p className="text-[11px] text-muted">{today.pendingGcash} GCash payments are pending manual verification. Review merchant receipts before marking verified.</p>
        </Card>
      </section>
    </div>
  );
}
