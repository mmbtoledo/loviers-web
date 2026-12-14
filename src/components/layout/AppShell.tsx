import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "@/auth/AuthContext";
import { Logo } from "@/components/ui/Logo";
import { ROLE_META } from "@/lib/roles";

export function AppShell() {
  const { session, logout } = useAuth();
  const navigate = useNavigate();
  if (!session) return null;
  const meta = ROLE_META[session.role];

  return (
    <div className="flex min-h-screen bg-canvas">
      <aside className="flex w-56 shrink-0 flex-col justify-between bg-sidebar px-[18px] pb-6 pt-[29px] print:hidden">
        <div>
          <Logo />
          <nav aria-label="Primary" className="mt-9">
            <ul>
              {meta.nav.map((item) => (
                <li key={item.href}>
                  <NavLink to={item.href}
                    className={({ isActive }) => `flex h-[46px] items-center gap-3 text-xs ${isActive ? "font-bold text-brand" : "text-ink hover:text-brand"}`}>
                    {({ isActive }) => (<><span aria-hidden className="w-3 text-center">{isActive ? "›" : "◇"}</span>{item.label}</>)}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <div className="text-[11px] leading-[1.8] text-muted">
          <p>STAFF-ONLY SYSTEM</p>
          <p>{meta.accessNote}</p>
          <p className="mt-3">{session.name}</p>
          <div className="flex items-center gap-4">
            <span>{meta.label}</span>
            <button type="button" onClick={() => { logout(); navigate("/login", { replace: true }); }}
              className="hover:text-brand focus-visible:outline-2 focus-visible:outline-brand">↪ Sign out</button>
          </div>
        </div>
      </aside>
      <main className="min-w-0 flex-1 p-8"><Outlet /></main>
    </div>
  );
}

export function PageHeading({ title, subtitle, action, crumb }: {
  title: string; subtitle?: string; action?: React.ReactNode; crumb?: string;
}) {
  return (
    <header className="flex items-center gap-5">
      <div className="flex-1">
        {crumb && <p className="text-[11px] leading-[1.6] text-muted">{crumb}</p>}
        <h1 className="text-[28px] font-semibold leading-[1.6]">{title}</h1>
        {subtitle && <p className="text-[13px] leading-[1.6] text-muted">{subtitle}</p>}
      </div>
      {action}
    </header>
  );
}
