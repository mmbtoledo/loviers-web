import { Link, useLocation } from "react-router-dom";
import { useAuth } from "@/auth/AuthContext";
import { PageHeading } from "@/components/layout/AppShell";
import { Card } from "@/components/ui/Card";
import { ROLE_META } from "@/lib/roles";

/** Screens that exist in the Figma but are not built yet. */
export default function Placeholder() {
  const { pathname } = useLocation();
  const { session } = useAuth();
  const item = session && ROLE_META[session.role].nav.find((n) => n.href === pathname);
  if (!item) return <NotFound />;
  return (
    <div className="flex flex-col gap-6">
      <PageHeading title={item.label} />
      <Card>
        <p className="text-base font-semibold">Screen coming next</p>
        <p className="mt-1 text-xs text-muted">This section is in the Figma design and is queued to be built.</p>
      </Card>
    </div>
  );
}

export function NotFound() {
  return (
    <div className="flex flex-col items-start gap-3 p-8">
      <h1 className="text-[28px] font-semibold">Page not found</h1>
      <p className="text-sm text-muted">That address doesn’t exist in this workspace.</p>
      <Link to="/" className="text-sm font-semibold text-brand hover:underline">Go to your home page</Link>
    </div>
  );
}
