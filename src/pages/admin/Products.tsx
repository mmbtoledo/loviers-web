import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "@/api/client";
import { ApiError, CATEGORIES, type Product } from "@/api/types";
import { PageHeading } from "@/components/layout/AppShell";
import { Button } from "@/components/ui/Button";
import { DataTable, StatusDot, type Column } from "@/components/ui/DataTable";
import { Modal } from "@/components/ui/Modal";
import { Notice } from "@/components/ui/Notice";
import { FilterSelect, SearchBox } from "@/components/ui/SearchBox";
import { cmp, formatKg, formatPHP } from "@/lib/money";

export default function Products() {
  const [rows, setRows] = useState<Product[] | null>(null);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [status, setStatus] = useState("all");
  const [stock, setStock] = useState("all");
  const [toDelete, setToDelete] = useState<Product | null>(null);
  const [deleteError, setDeleteError] = useState("");

  const load = () => api.listProducts().then(setRows);
  useEffect(() => { void load(); }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (rows ?? []).filter((p) =>
      (!q || p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q)) &&
      (category === "all" || p.category === category) &&
      (status === "all" || (status === "active") === p.active) &&
      (stock === "all" || (stock === "out" ? cmp(p.stockKg, "0") === 0 : cmp(p.stockKg, "0") > 0 && cmp(p.stockKg, p.lowStockKg) <= 0)),
    );
  }, [rows, query, category, status, stock]);

  async function confirmDelete() {
    if (!toDelete) return;
    try { await api.deleteProduct(toDelete.id); setToDelete(null); setDeleteError(""); await load(); }
    catch (e) { if (e instanceof ApiError) setDeleteError(e.message); else throw e; }
  }

  const link = "hover:text-brand hover:underline";
  const columns: Column<Product>[] = [
    { header: "SKU", cell: (p) => p.sku },
    { header: "Product", cell: (p) => p.name },
    { header: "Category", cell: (p) => p.category },
    { header: "Price / kg", cell: (p) => formatPHP(p.pricePerKg) },
    { header: "Stock", cell: (p) => formatKg(p.stockKg) },
    { header: "Status", cell: (p) => <StatusDot active={p.active} /> },
    { header: "Actions", className: "whitespace-nowrap", cell: (p) => p.active ? (
      <><Link className={link} to={`/admin/products/${p.id}`}>View</Link> · <Link className={link} to={`/admin/products/${p.id}/edit`}>Edit</Link></>
    ) : (
      <><Link className={link} to={`/admin/products/${p.id}/edit`}>Edit</Link> · <button type="button" className={link} onClick={() => { setDeleteError(""); setToDelete(p); }}>Delete</button></>
    ) },
  ];

  return (
    <div className="flex flex-col gap-6">
      <PageHeading title="Products" subtitle="Manage your meat catalog, pricing and stock thresholds."
        action={<Link to="/admin/products/new" className="inline-flex h-[42px] items-center rounded-lg bg-brand px-4 text-[13px] font-semibold text-white hover:bg-brand-dark">+&nbsp; Add product</Link>} />

      <div className="flex flex-wrap items-center gap-2.5">
        <SearchBox value={query} onChange={setQuery} placeholder="Search product name or SKU…" />
        <FilterSelect label="Category" value={category} onChange={setCategory} options={[{ value: "all", label: "All categories" }, ...CATEGORIES.map((c) => ({ value: c, label: c }))]} />
        <FilterSelect label="Status" value={status} onChange={setStatus} options={[{ value: "all", label: "All statuses" }, { value: "active", label: "Active" }, { value: "inactive", label: "Inactive" }]} />
        <FilterSelect label="Stock" value={stock} onChange={setStock} options={[{ value: "all", label: "Stock: All" }, { value: "low", label: "Stock: Low" }, { value: "out", label: "Stock: Out" }]} />
        <p className="text-xs text-muted">{filtered.length} products</p>
      </div>

      {rows ? <DataTable columns={columns} rows={filtered} rowKey={(p) => p.id} unit="products" empty="No products match these filters." /> : <p className="text-sm text-muted">Loading…</p>}

      <Notice title="Keep historical records intact">Unused products can be deleted. Products linked to sales or stock movements can only be made inactive.</Notice>

      {toDelete && (
        <Modal title={`Delete ${toDelete.name}?`} subtitle={`${toDelete.sku} · This cannot be undone.`} onClose={() => setToDelete(null)}
          actions={<><Button variant="secondary" onClick={() => setToDelete(null)}>Cancel</Button><Button variant="danger" onClick={confirmDelete}>Delete product</Button></>}>
          {deleteError ? <Notice tone="danger" title="This product can’t be deleted">{deleteError}</Notice>
            : <Notice tone="warning" title="Only unused products can be deleted">If it was ever sold, keep it and leave it inactive instead.</Notice>}
        </Modal>
      )}
    </div>
  );
}
