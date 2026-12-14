# Lovier's Meatshop — Web (frontend draft)

React 19 · TypeScript · Vite · Tailwind CSS v4 · React Router · decimal.js
Matches the documented stack (React front end → Node/Express API → MySQL).
The back end does not exist yet: `src/api/client.ts` is a **mock server** kept in the browser.

## Run
    npm install
    npm run dev          # http://localhost:5173
    npm test             # 28 automated checks (money math, server rules, main screens)

## Demo accounts (password for all: demo1234)
| Username        | Role        | Lands on               |
|-----------------|-------------|------------------------|
| ana.reyes       | Employee    | /employee/pos          |
| miguel.santos   | Admin       | /admin/dashboard       |
| lovier.cruz     | Super Admin | /super-admin/accounts  |
(benjie.ramos is an inactive account: sign-in is refused.)

## What works
- Sign in (+ invalid-credentials state), role-based menus and area guards
- Employee POS: catalog tabs/search, cart with weight + bargain price, cash checkout with change,
  GCash pending/verified, receipt preview and print (80 mm)
- Admin: dashboard (sample numbers), Products (list, filters, view, add, edit, delete rules)
- Super Admin: Accounts list (read-only)
- Everything else is a "Screen coming next" placeholder.

## Where things are
- `src/lib/money.ts`      exact money/kilo math (strings + Decimal, round half-up). Never use plain numbers for money.
- `src/api/client.ts`     the mock server. Replace its functions with fetch() calls to Express later.
- `src/api/seed.ts`       demo data. Reset: clear this site's browser storage.
- `src/lib/roles.ts`      menus and which role may open which area
- `src/pages/...`         one folder per role; `src/components/ui` shared pieces

## Decisions still open (see the chat)
Shared role accounts vs individual accounts · profit formula · SKU/status/threshold fields missing from the
DB schema · duplicate product = block (Figma) or add stock (FR-07) · GCash pending deducts stock?
(Figma: no) · shop city on receipts (Figma: Quezon City, docs: Mandaluyong City)

## Not production-safe yet
Demo password, browser-stored data and the browser-held session are placeholders. The real server must
verify passwords (bcrypt), issue a signed httpOnly session, enforce roles and re-check every total and stock level.
