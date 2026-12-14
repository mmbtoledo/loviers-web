export type Role = "employee" | "admin" | "super-admin";
export type NavItem = { label: string; href: string };

const ADMIN_NAV: NavItem[] = [
  { label: "Dashboard", href: "/admin/dashboard" },
  { label: "Products", href: "/admin/products" },
  { label: "Categories", href: "/admin/categories" },
  { label: "Inventory", href: "/admin/inventory" },
  { label: "Suppliers", href: "/admin/suppliers" },
  { label: "Sales & payments", href: "/admin/sales-payments" },
  { label: "Expenses", href: "/admin/expenses" },
  { label: "Losses", href: "/admin/losses" },
  { label: "Reports", href: "/admin/reports" },
];

// Menus follow the Figma. Note: in the Figma the Super Admin also sees every Admin page.
export const ROLE_META: Record<
  Role,
  { label: string; destination: string; home: string; accessNote: string; nav: NavItem[] }
> = {
  employee: {
    label: "Employee",
    destination: "Point of sale",
    home: "/employee/pos",
    accessNote: "Counter operations only",
    nav: [
      { label: "Point of sale", href: "/employee/pos" },
      { label: "Reservations", href: "/employee/reservations" },
      { label: "Supplier deliveries", href: "/employee/supplier-deliveries" },
    ],
  },
  admin: {
    label: "Admin",
    destination: "Store dashboard",
    home: "/admin/dashboard",
    accessNote: "Store management access",
    nav: ADMIN_NAV,
  },
  "super-admin": {
    label: "Super Admin",
    destination: "Account management",
    home: "/super-admin/accounts",
    accessNote: "System + management access",
    nav: [
      { label: "Accounts", href: "/super-admin/accounts" },
      { label: "Settings", href: "/super-admin/settings" },
      { label: "Audit logs", href: "/super-admin/audit-logs" },
      ...ADMIN_NAV,
    ],
  },
};

export const ROLES = Object.keys(ROLE_META) as Role[];

/** Which roles may open which URL area. (The real server must enforce this too.) */
export function canAccess(role: Role, pathname: string): boolean {
  if (pathname.startsWith("/employee")) return role === "employee";
  if (pathname.startsWith("/admin")) return role === "admin" || role === "super-admin";
  if (pathname.startsWith("/super-admin")) return role === "super-admin";
  return true;
}
