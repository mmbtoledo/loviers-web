import { Navigate, Outlet, useLocation } from "react-router-dom";
import { ROLE_META, canAccess } from "@/lib/roles";
import { useAuth } from "./AuthContext";

/** Anyone signed in. Others are sent to /login. */
export function RequireAuth() {
  const { session } = useAuth();
  const location = useLocation();
  if (!session) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return <Outlet />;
}

/** Signed in AND allowed in this area. Others are sent to their own home page. */
export function RequireArea() {
  const { session } = useAuth();
  const { pathname } = useLocation();
  if (!session) return <Navigate to="/login" replace />;
  if (!canAccess(session.role, pathname)) return <Navigate to={ROLE_META[session.role].home} replace />;
  return <Outlet />;
}
