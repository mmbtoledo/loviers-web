import { useState, type FormEvent } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { ClipboardCheck, Handshake, LockKeyhole, Scale } from "lucide-react";
import { ApiError } from "@/api/types";
import { useAuth } from "@/auth/AuthContext";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/Field";
import { Logo } from "@/components/ui/Logo";
import { ROLES, ROLE_META } from "@/lib/roles";

const principles = [
  { icon: Scale, label: "Weigh accurately" },
  { icon: ClipboardCheck, label: "Record clearly" },
  { icon: Handshake, label: "Serve with care" },
];

export default function Login() {
  const { session, login } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);

  if (session) return <Navigate to={ROLE_META[session.role].home} replace />;

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const s = await login(username, password);
      navigate(ROLE_META[s.role].home, { replace: true });
    } catch (err) {
      if (err instanceof ApiError) setFailed(true); else throw err;
    } finally { setBusy(false); }
  }

  return (
    <div className="flex min-h-screen bg-canvas">
      <section className="hidden w-[580px] shrink-0 flex-col justify-between bg-brand p-14 lg:flex">
        <Logo tone="light" />
        <div className="flex flex-col gap-7">
          <p className="text-[11px] font-semibold tracking-wide text-brand-soft">YOUR DAILY COUNTER COMPANION</p>
          <h1 className="font-serif text-[58px] font-normal leading-[1.12] text-surface">Good work.<br />Fresh starts.<br />Every day.</h1>
          <p className="w-[370px] text-[15px] leading-[1.7] text-brand-soft">One dependable workspace for the people behind Lovier’s Meatshop.</p>
          <div className="h-px w-full bg-brand-mid" />
          <ul className="flex gap-6">
            {principles.map(({ icon: Icon, label }) => (
              <li key={label} className="flex flex-1 flex-col gap-3 text-xs text-surface"><Icon size={24} strokeWidth={1.5} aria-hidden />{label}</li>
            ))}
          </ul>
        </div>
        <p className="text-[11px] text-brand-soft">Lovier’s Meatshop · Staff access only</p>
      </section>

      <main className="flex flex-1 flex-col items-center justify-center gap-8 px-6 py-12">
        <div className="flex w-full max-w-[440px] flex-col gap-[26px]">
          <header className="flex flex-col gap-2.5">
            <p className="text-[11px] font-semibold tracking-wide text-brand">WELCOME BACK</p>
            <h2 className="text-[34px] font-semibold leading-tight">Sign in to your workspace</h2>
            <p className="text-sm text-muted">Use the staff credentials assigned to you.</p>
          </header>

          <form onSubmit={onSubmit} className="flex flex-col gap-[26px]" noValidate>
            {failed && (
              <div role="alert" className="rounded-lg bg-danger-bg p-3.5 text-xs leading-[1.6] text-danger">
                <p className="font-semibold">Username or password is incorrect</p>
                <p>Check your credentials and try again. Your entered details have been kept.</p>
              </div>
            )}
            <TextField label="Username" autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value)} required className="min-h-[70px]" />
            <TextField label="Password" type="password" hint="Passwords are case-sensitive." autoComplete="current-password"
              value={password} onChange={(e) => setPassword(e.target.value)} required className="min-h-[70px]" />
            <Button type="submit" disabled={busy || !username || !password} className="w-full">{busy ? "Signing in…" : "Sign in to workspace"}</Button>
            <p className="flex items-center gap-2 text-xs text-muted"><LockKeyhole size={15} aria-hidden />Need a password reset? Contact your Super Admin.</p>
          </form>

          <div className="flex flex-col gap-3.5 border-t border-line pt-[22px]">
            <p className="text-[11px] font-semibold tracking-wide text-muted">YOUR ACCOUNT DETERMINES YOUR DESTINATION</p>
            {ROLES.map((r) => (
              <div key={r} className="flex justify-between text-xs"><span>{ROLE_META[r].label}</span><span className="text-muted">{ROLE_META[r].destination} →</span></div>
            ))}
          </div>
        </div>
        <p className="text-[11px] text-muted">Secure staff-only access · No customer accounts</p>
      </main>
    </div>
  );
}
