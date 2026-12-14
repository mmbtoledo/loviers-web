import { useEffect, useState, type ReactNode } from "react";

export interface Column<T> { header: string; cell: (row: T) => ReactNode; className?: string }

export function DataTable<T>({ columns, rows, rowKey, pageSize = 6, unit = "records", empty = "Nothing to show." }: {
  columns: Column<T>[]; rows: T[]; rowKey: (row: T) => string | number; pageSize?: number; unit?: string; empty?: string;
}) {
  const [page, setPage] = useState(1);
  useEffect(() => setPage(1), [rows.length]);

  const pages = Math.max(1, Math.ceil(rows.length / pageSize));
  const current = Math.min(page, pages);
  const start = (current - 1) * pageSize;
  const slice = rows.slice(start, start + pageSize);

  return (
    <div className="overflow-hidden rounded-xl border border-line bg-surface">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] font-mono text-xs">
          <thead className="bg-sunken text-left text-muted">
            <tr className="h-[62px]">
              {columns.map((c) => <th key={c.header} scope="col" className={`px-[18px] font-semibold uppercase ${c.className ?? ""}`}>{c.header}</th>)}
            </tr>
          </thead>
          <tbody>
            {slice.map((row) => (
              <tr key={rowKey(row)} className="h-[62px]">
                {columns.map((c) => <td key={c.header} className={`px-[18px] ${c.className ?? ""}`}>{c.cell(row)}</td>)}
              </tr>
            ))}
            {!slice.length && <tr><td colSpan={columns.length} className="h-[120px] px-[18px] text-center font-sans text-[13px] text-muted">{empty}</td></tr>}
          </tbody>
        </table>
      </div>
      <div className="flex items-center justify-between px-[18px] py-[15px] text-[11px] text-muted">
        <p>{rows.length ? `Showing ${start + 1}–${Math.min(start + pageSize, rows.length)} of ${rows.length} ${unit}` : `0 ${unit}`}</p>
        {pages > 1 && (
          <nav aria-label="Pagination" className="flex items-center gap-3 text-xs text-brand">
            <button type="button" aria-label="Previous page" disabled={current === 1} onClick={() => setPage(current - 1)} className="disabled:opacity-30">‹</button>
            {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
              <button key={n} type="button" aria-current={n === current ? "page" : undefined} onClick={() => setPage(n)} className={n === current ? "font-bold underline" : "hover:underline"}>{n}</button>
            ))}
            <button type="button" aria-label="Next page" disabled={current === pages} onClick={() => setPage(current + 1)} className="disabled:opacity-30">›</button>
          </nav>
        )}
      </div>
    </div>
  );
}

export function StatusDot({ active }: { active: boolean }) {
  return <span className={active ? "text-success" : "text-muted"}>● {active ? "Active" : "Inactive"}</span>;
}
