import { Navigate, Route, Routes } from "react-router-dom";
import { RequireArea } from "@/auth/guards";
import { useAuth } from "@/auth/AuthContext";
import { AppShell } from "@/components/layout/AppShell";
import Dashboard from "@/pages/admin/Dashboard";
import ProductForm from "@/pages/admin/ProductForm";
import Products from "@/pages/admin/Products";
import Pos from "@/pages/employee/Pos";
import Login from "@/pages/Login";
import Placeholder, { NotFound } from "@/pages/Placeholder";
import Accounts from "@/pages/superadmin/Accounts";
import { ROLE_META } from "@/lib/roles";

function Home() {
  const { session } = useAuth();
  return <Navigate to={session ? ROLE_META[session.role].home : "/login"} replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/" element={<Home />} />
      <Route element={<RequireArea />}>
        <Route element={<AppShell />}>
          <Route path="/employee/pos" element={<Pos />} />
          <Route path="/employee/:section" element={<Placeholder />} />

          <Route path="/admin/dashboard" element={<Dashboard />} />
          <Route path="/admin/products" element={<Products />} />
          <Route path="/admin/products/new" element={<ProductForm mode="new" />} />
          <Route path="/admin/products/:id" element={<ProductForm mode="view" />} />
          <Route path="/admin/products/:id/edit" element={<ProductForm mode="edit" />} />
          <Route path="/admin/:section" element={<Placeholder />} />

          <Route path="/super-admin/accounts" element={<Accounts />} />
          <Route path="/super-admin/:section" element={<Placeholder />} />
        </Route>
      </Route>
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
