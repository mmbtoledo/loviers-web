import { useEffect, useState } from "react";
import { api } from "@/api/client";
import type { Account } from "@/api/types";
import { PageHeading } from "@/components/layout/AppShell";
import { Button } from "@/components/ui/Button";
import { DataTable, StatusDot, type Column } from "@/components/ui/DataTable";
import { Notice } from "@/components/ui/Notice";
import { ROLE_META } from "@/lib/roles";

export default function Accounts() {
  const [rows, setRows] = useState<Account[] | null>(null);
  useEffect(() => { api.listAccounts().then(setRows); }, []);

  const columns: Column<Account>[] = [
    { header: "Staff name", cell: (a) => <span className="font-sans text-[13px] font-semibold">{a.fullName}</span> },
    { header: "Username", cell: (a) => a.username },
    { header: "Role", cell: (a) => ROLE_META[a.role].label },
    { header: "Status", cell: (a) => <StatusDot active={a.active} /> },
    { header: "Last sign-in", cell: (a) => a.lastSignIn },
  ];

  return (
    <div className="flex flex-col gap-6">
      <PageHeading title="Accounts" subtitle="Manage staff access, roles and password resets."
        action={<Button disabled title="Not connected yet">+ Add account</Button>} />
      {rows ? <DataTable columns={columns} rows={rows} rowKey={(a) => a.id} unit="accounts" /> : <p className="text-sm text-muted">Loading…</p>}
      <Notice title="Read-only for now">Adding, editing and resetting accounts will be connected once the team decides between shared role accounts and individual staff accounts.</Notice>
    </div>
  );
}
