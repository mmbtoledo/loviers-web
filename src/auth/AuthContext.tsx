import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { api } from "@/api/client";
import type { Session } from "@/api/types";

interface AuthValue {
  session: Session | null;
  login: (username: string, password: string) => Promise<Session>;
  logout: () => void;
}
const Ctx = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(() => api.getSession());
  const login = useCallback(async (u: string, p: string) => {
    const s = await api.login(u, p);
    setSession(s);
    return s;
  }, []);
  const logout = useCallback(() => { api.logout(); setSession(null); }, []);
  const value = useMemo(() => ({ session, login, logout }), [session, login, logout]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth(): AuthValue {
  const v = useContext(Ctx);
  if (!v) throw new Error("useAuth must be used inside <AuthProvider>");
  return v;
}
