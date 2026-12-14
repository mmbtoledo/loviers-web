import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "@/api/client";
import { ApiError, CATEGORIES, type Category, type Product } from "@/api/types";
import { PageHeading } from "@/components/layout/AppShell";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { SelectField, TextAreaField, TextField } from "@/components/ui/Field";
import { Notice } from "@/components/ui/Notice";
import { formatPHP, isMoney } from "@/lib/money";

interface Form { name: string; sku: string; category: Category; pricePerKg: string; costPerKg: string; lowStockKg: string; active: boolean; description: string }
const blank: Form = { name: "", sku: "", category: "Pork", pricePerKg: "", costPerKg: "", lowStockKg: "5.00", active: true, description: "" };

export default function ProductForm({ mode }: { mode: "new" | "edit" | "view" }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const [form, setForm] = useState<Form>(blank);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [banner, setBanner] = useState<{ title: string; body: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(mode === "new");
  const [missing, setMissing] = useState(false);
  const readOnly = mode === "view";

  useEffect(() => {
    if (mode === "new") return;
    api.getProduct(Number(id)).then((p: Product) => {
      setForm({ name: p.name, sku: p.sku, category: p.category, pricePerKg: p.pricePerKg, costPerKg: p.costPerKg, lowStockKg: p.lowStockKg, active: p.active, description: p.description });
      setLoaded(true);
    }).catch(() => setMissing(true));
  }, [id, mode]);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm((f) => ({ ...f, [k]: v }));

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setErrors({}); setBanner(null); setBusy(true);
    const payload = { ...form, pricePerKg: form.pricePerKg.trim(), costPerKg: form.costPerKg.trim() || "0.00", lowStockKg: form.lowStockKg.trim() };
    try {
      if (mode === "edit") await api.updateProduct(Number(id), payload); else await api.createProduct(payload);
      navigate("/admin/products");
    } catch (err) {
      if (!(err instanceof ApiError)) throw err;
      setErrors(err.detail ?? {});
      if (err.code === "DUPLICATE_NAME") {
        setBanner({ title: "A product with this name already exists", body: `${err.message} Open the existing product or choose a unique name. Your entered pricing and category are kept.` });
        setErrors({ name: "This name is already in use." });
      }
    } finally { setBusy(false); }
  }

  if (missing) return <Notice tone="danger" title="Product not found">It may have been deleted. <Link className="underline" to="/admin/products">Back to products</Link></Notice>;
  if (!loaded) return <p className="text-sm text-muted">Loading…</p>;

  const title = mode === "new" ? "Add product" : mode === "edit" ? "Edit product" : form.name;
  const previewPrice = isMoney(form.pricePerKg) ? formatPHP(form.pricePerKg) : "₱—";

  return (
    <div className="flex flex-col gap-6">
      <PageHeading crumb={`Products  /  ${mode === "new" ? "New record" : form.sku}`} title={title} subtitle="Manage your meat catalog, pricing and stock thresholds."
        action={<Link to="/admin/products" className="inline-flex h-[42px] items-center rounded-lg border border-line bg-surface px-4 text-[13px] font-semibold hover:bg-sunken">Back to products</Link>} />

      {banner && <Notice tone="danger" title={banner.title}>{banner.body}</Notice>}

      <div className="flex flex-col items-start gap-6 xl:flex-row">
        <form onSubmit={onSubmit} noValidate className="flex w-full max-w-[730px] flex-col gap-5 rounded-xl border border-line bg-surface p-6 xl:w-[730px]">
          <p className="text-base font-semibold">Product information</p>
          <fieldset disabled={readOnly} className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
            <TextField label="Product name" required value={form.name} error={errors.name} onChange={(e) => set("name", e.target.value)} />
            <TextField label="SKU" required value={form.sku} error={errors.sku} onChange={(e) => set("sku", e.target.value)} />
            <SelectField label="Category" required value={form.category} onChange={(e) => set("category", e.target.value as Category)}>
              {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </SelectField>
            <TextField label="Selling price / kg (₱)" required inputMode="decimal" value={form.pricePerKg} error={errors.pricePerKg} onChange={(e) => set("pricePerKg", e.target.value)} />
            <TextField label="Reference cost / kg (₱)" inputMode="decimal" value={form.costPerKg} error={errors.costPerKg} onChange={(e) => set("costPerKg", e.target.value)} />
            <TextField label="Low-stock threshold (kg)" required inputMode="decimal" value={form.lowStockKg} error={errors.lowStockKg} onChange={(e) => set("lowStockKg", e.target.value)} />
            <SelectField label="Status" value={form.active ? "active" : "inactive"} onChange={(e) => set("active", e.target.value === "active")}>
              <option value="active">Active</option><option value="inactive">Inactive</option>
            </SelectField>
            <TextAreaField label="Description" value={form.description} onChange={(e) => set("description", e.target.value)} />
          </fieldset>
          {readOnly ? (
            <div className="flex gap-3"><Link to={`/admin/products/${id}/edit`} className="inline-flex h-[42px] items-center rounded-lg bg-brand px-4 text-[13px] font-semibold text-white hover:bg-brand-dark">Edit product</Link></div>
          ) : (
            <div className="flex gap-3">
              <Button type="submit" disabled={busy}>{busy ? "Saving…" : mode === "new" ? "Add product" : "Save changes"}</Button>
              <Button variant="secondary" onClick={() => navigate("/admin/products")}>Cancel</Button>
            </div>
          )}
        </form>

        <div className="flex w-full flex-col gap-6 xl:flex-1">
          <Card className="flex flex-col gap-5">
            <p className="text-base font-semibold">Counter preview</p>
            <div><Badge tone={form.active ? "success" : "neutral"}>{form.category} · {form.active ? "Active" : "Inactive"}</Badge></div>
            <p className="text-[23px] font-semibold">{form.name || "Product name"}</p>
            <p className="text-lg">{previewPrice} / kg</p>
            <p className="text-xs text-muted">Only selling price and available kg appear at the counter. Cost and profit information stay in management.</p>
          </Card>
          <Notice title="Stock is managed separately">Adding or editing a product does not add inventory. Record actual received kg through supplier deliveries.</Notice>
        </div>
      </div>
    </div>
  );
}
