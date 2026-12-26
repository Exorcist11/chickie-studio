import { screen, waitFor, fireEvent } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { mockApi } from "../test/mockApi";
import { renderPage } from "../test/renderPage";
import { DashboardHome } from "./DashboardHome";

const auth = vi.hoisted(() => ({ role: "ROLE_ADMIN" }));
vi.mock("../context/AuthContext", () => ({
  useAuth: () => ({
    user: { fullName: "Lan Anh", role: auth.role },
    hasRole: (roles: string | string[]) => [roles].flat().includes(auth.role),
  }),
}));

const queueItem = {
  bookingId: 7,
  bookingCode: "CK-007",
  customerName: "Minh Thư",
  customerPhone: "0901234567",
  status: "DEPOSITED",
  deliveryMethod: "PICKUP_STORE",
  rentalStartDate: "2026-12-26",
  rentalEndDate: "2026-12-27",
  holdExpiresAt: "2026-12-26T10:30:00",
  items: [{ bookingItemId: 1, productName: "Váy lụa", variantName: "M", barcode: "VL-01" }],
  totalRentalPrice: 200000,
  totalDepositPrice: 300000,
  isRentalPaid: false,
};

const routes = {
  "GET /api/admin/dashboard/summary": {
    todayDeliverCount: 3,
    todayReturnCount: 2,
    overdueCount: 9,
    expiringHoldCount: 1,
    totalActiveRentals: 14,
  },
  "GET /api/admin/dashboard/action-queue": [queueItem],
  "GET /api/admin/reports/revenue-summary": { cashTotal: 150000, bankTransferTotal: 0, totalNetRevenue: 654000 },
  "GET /api/admin/reports/revenue-chart": [],
  "GET /api/admin/reports/revenue-details": [],
};

describe("DashboardHome", () => {
  beforeEach(() => {
    auth.role = "ROLE_ADMIN";
  });

  it("shows live counts and the delivery queue", async () => {
    mockApi(routes);
    renderPage(<DashboardHome />);
    expect(await screen.findByText("CK-007")).toBeInTheDocument();
    expect(await screen.findByText("14")).toBeInTheDocument();
    expect(screen.getByText("Chưa thu đủ")).toBeInTheDocument();
    expect(await screen.findByText(/654\.000/)).toBeInTheDocument();
  });

  it("loads the expiring holds queue when the tab is selected", async () => {
    const api = mockApi(routes);
    renderPage(<DashboardHome />);
    fireEvent.click(await screen.findByRole("tab", { name: /Sắp hết hạn giữ chỗ/ }));
    await waitFor(() => expect(api.lastCall("GET", "/api/admin/dashboard/action-queue")?.search).toContain("EXPIRING_HOLD"));
    expect(await screen.findByText(/10:30/)).toBeInTheDocument();
  });

  it("hides revenue from staff", async () => {
    auth.role = "ROLE_STAFF";
    const api = mockApi(routes);
    renderPage(<DashboardHome />);
    await screen.findByText("CK-007");
    expect(screen.queryByText("Doanh thu hôm nay")).not.toBeInTheDocument();
    expect(api.calls.some((call) => /revenue-(chart|details)/.test(call.path))).toBe(false);
  });
});
