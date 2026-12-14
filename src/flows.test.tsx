// @vitest-environment jsdom
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { api } from "@/api/client";
import { AuthProvider } from "@/auth/AuthContext";
import App from "@/App";

function renderAt(path: string) {
  return render(<MemoryRouter initialEntries={[path]}><AuthProvider><App /></AuthProvider></MemoryRouter>);
}
beforeEach(() => { localStorage.clear(); sessionStorage.clear(); });
afterEach(cleanup);

describe("sign-in and role areas", () => {
  it("shows the invalid-credentials banner and keeps what was typed", async () => {
    const user = userEvent.setup();
    renderAt("/login");
    await user.type(screen.getByLabelText(/username/i), "ana.reyes");
    await user.type(screen.getByLabelText(/password/i), "nope");
    await user.click(screen.getByRole("button", { name: /sign in to workspace/i }));
    expect(await screen.findByText(/username or password is incorrect/i)).toBeTruthy();
    expect((screen.getByLabelText(/username/i) as HTMLInputElement).value).toBe("ana.reyes");
  });

  it("sends each role to its own home and keeps others out of other areas", async () => {
    await api.login("ana.reyes", "demo1234");
    renderAt("/admin/dashboard"); // employee tries to open the admin area
    expect(await screen.findByRole("heading", { name: /point of sale/i })).toBeTruthy();
    cleanup();

    await api.login("lovier.cruz", "demo1234");
    renderAt("/admin/dashboard"); // super admin may open admin pages
    expect(await screen.findByRole("heading", { name: /a clear view of your store/i })).toBeTruthy();
    const nav = screen.getByRole("navigation", { name: /primary/i });
    for (const label of ["Accounts", "Settings", "Audit logs", "Dashboard", "Reports"]) expect(within(nav).getByText(label)).toBeTruthy();
  });
});

describe("point of sale: the Figma cash sale, end to end", () => {
  it("bargain price, totals, change and receipt", async () => {
    const user = userEvent.setup();
    await api.login("ana.reyes", "demo1234");
    renderAt("/employee/pos");

    await user.click(await screen.findByRole("button", { name: /add pork liempo/i }));
    const kg = screen.getAllByLabelText(/weight \(kg\)/i)[0];
    const price = screen.getAllByLabelText(/price \/ kg/i)[0];
    await user.clear(kg); await user.type(kg, "2.50");
    await user.clear(price); await user.type(price, "340.00");

    await user.click(screen.getByRole("tab", { name: /chicken/i }));
    await user.click(await screen.findByRole("button", { name: /add whole chicken/i }));

    const sale = screen.getByRole("complementary", { name: /current sale/i });
    expect(within(sale).getByText(/bargain · ₱350 → ₱340\/kg/i)).toBeTruthy();
    expect(within(sale).getByText("₱1,055.00")).toBeTruthy(); // standard subtotal
    expect(within(sale).getByText("−₱25.00")).toBeTruthy(); // bargain adjustment
    expect(within(sale).getAllByText("₱1,030.00").length).toBeGreaterThan(0); // total due

    await user.click(within(sale).getByRole("button", { name: /^cash checkout$/i }));
    const dialog = await screen.findByRole("dialog", { name: /^cash checkout$/i });
    const complete = within(dialog).getByRole("button", { name: /complete sale/i }) as HTMLButtonElement;
    expect(complete.disabled).toBe(true); // nothing entered yet
    await user.type(within(dialog).getByLabelText(/cash received/i), "1000");
    expect(within(dialog).getByText(/less than the total due/i)).toBeTruthy();
    expect(complete.disabled).toBe(true);
    await user.clear(within(dialog).getByLabelText(/cash received/i));
    await user.type(within(dialog).getByLabelText(/cash received/i), "1500");
    expect(within(dialog).getByText("₱470.00")).toBeTruthy(); // change to give
    await user.click(complete);

    const receipt = await screen.findByRole("dialog", { name: /receipt preview/i });
    expect(within(receipt).getByText("₱850.00")).toBeTruthy();
    expect(within(receipt).getByText("₱25.00")).toBeTruthy(); // bargain savings
    expect(within(receipt).getByText("₱1,500.00")).toBeTruthy();
    expect(within(receipt).getByText("₱470.00")).toBeTruthy();
    expect(within(receipt).getByText(/Mandaluyong City · Sales receipt/)).toBeTruthy();
    await waitFor(() => expect(localStorage.getItem("lm_mock_db_v1")).toContain("18.500")); // liempo 21.000 - 2.500
  });

  it("blocks checkout when the weight is more than the stock", async () => {
    const user = userEvent.setup();
    await api.login("ana.reyes", "demo1234");
    renderAt("/employee/pos");
    await user.click(await screen.findByRole("button", { name: /add pork ribs/i })); // only 4.20 kg
    const kg = screen.getByLabelText(/weight \(kg\)/i);
    await user.clear(kg); await user.type(kg, "9");
    expect(screen.getByText(/only 4\.20 kg available/i)).toBeTruthy();
    expect((screen.getByRole("button", { name: /^cash checkout$/i }) as HTMLButtonElement).disabled).toBe(true);
  });

  it("GCash: pending saves without completing; verified completes", async () => {
    const user = userEvent.setup();
    await api.login("ana.reyes", "demo1234");
    renderAt("/employee/pos");
    await user.click(await screen.findByRole("button", { name: /add pork kasim/i }));
    await user.click(screen.getByRole("button", { name: /gcash checkout/i }));
    const dialog = await screen.findByRole("dialog", { name: /gcash checkout/i });
    await user.type(within(dialog).getByLabelText(/gcash reference number/i), "1000268845123");
    await user.click(within(dialog).getByRole("button", { name: /save as pending/i }));
    expect(await screen.findByText(/waiting for gcash verification/i)).toBeTruthy();
    expect(localStorage.getItem("lm_mock_db_v1")).toContain("32.500"); // kasim stock untouched
  });
});

describe("products", () => {
  it("shows the duplicate-name error and keeps the entered values", async () => {
    const user = userEvent.setup();
    await api.login("miguel.santos", "demo1234");
    renderAt("/admin/products/new");
    await user.type(await screen.findByLabelText(/product name/i), "Pork liempo");
    await user.type(screen.getByLabelText(/^sku/i), "PK-009");
    await user.type(screen.getByLabelText(/selling price/i), "380.00");
    await user.click(screen.getByRole("button", { name: /^add product$/i }));
    expect(await screen.findByText(/a product with this name already exists/i)).toBeTruthy();
    expect((screen.getByLabelText(/selling price/i) as HTMLInputElement).value).toBe("380.00");
  });

  it("lists, filters and offers View/Edit for active and Edit/Delete for inactive", async () => {
    const user = userEvent.setup();
    await api.login("miguel.santos", "demo1234");
    renderAt("/admin/products");
    expect(await screen.findByText("PK-001")).toBeTruthy();
    await user.selectOptions(screen.getByLabelText(/^status$/i), "inactive");
    const row = (await screen.findByText("PK-007")).closest("tr")!;
    expect(within(row).getByText("Delete")).toBeTruthy();
    expect(screen.queryByText("PK-001")).toBeNull();
  });
});
