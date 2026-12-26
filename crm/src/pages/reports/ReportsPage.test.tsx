import { fireEvent, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { mockApi } from "../../test/mockApi";
import { renderPage } from "../../test/renderPage";
import { getPresetRange } from "./presetRange";
import { ReportsPage } from "./ReportsPage";

const saveFile = vi.hoisted(() => vi.fn());
vi.mock("../../utils/saveFile", () => ({ saveFile }));

const point = { label: "26/12", rentalIncome: 1000000, surchargeIncome: 0, depositCollected: 0, depositRefunded: 0, completedOrders: 4 };
const routes = {
  "GET /api/admin/reports/revenue-summary": { totalNetRevenue: 1234000, totalOrdersCompleted: 4 },
  "GET /api/admin/reports/revenue-chart": [point],
  "GET /api/admin/reports/revenue-details": [point],
  "GET /api/admin/reports/top-products": [
    { productId: 1, productName: "Váy lụa", categoryName: "Váy", rentalCount: 12, revenue: 900000, utilizationPercent: 41.25 },
  ],
  "GET /api/admin/reports/warehouse-utilization": [
    { categoryId: 1, categoryName: "Áo dài", itemCount: 5, rentedDays: 20, availableDays: 150, utilizationPercent: 13.3 },
  ],
  "GET /api/admin/reports/dead-stock": [
    { productId: 2, productName: "Vest cũ", categoryName: "Vest", rentalPrice: 100000, itemCount: 1, lastRentedDate: null, idleDays: 90 },
  ],
  "GET /api/admin/reports/revenue-export": () => new Response("xlsx"),
};

describe("getPresetRange", () => {
  const today = new Date(2026, 0, 15);
  it.each([
    ["today", "2026-01-15", "2026-01-15"],
    ["thisMonth", "2026-01-01", "2026-01-15"],
    ["lastMonth", "2025-12-01", "2025-12-31"],
    ["thisYear", "2026-01-01", "2026-01-15"],
  ] as const)("%s", (preset, startDate, endDate) => {
    expect(getPresetRange(preset, today)).toEqual({ startDate, endDate });
  });
});

describe("ReportsPage", () => {
  it("shows revenue and exports the selected range", async () => {
    const api = mockApi(routes);
    renderPage(<ReportsPage />);
    expect(await screen.findByText(/1\.234\.000/)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Từ ngày"), { target: { value: "2026-01-02" } });
    fireEvent.click(screen.getByRole("button", { name: "Xuất Excel" }));
    await waitFor(() => expect(saveFile).toHaveBeenCalled());
    expect(api.lastCall("GET", "/api/admin/reports/revenue-export")?.search).toContain("startDate=2026-01-02");
  });

  it("switches between product, warehouse and idle stock reports", async () => {
    const api = mockApi(routes);
    renderPage(<ReportsPage />);
    fireEvent.click(screen.getByRole("tab", { name: "Sản phẩm thuê nhiều" }));
    expect(await screen.findByText("41.3%")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("tab", { name: "Hiệu suất kho" }));
    expect(await screen.findByRole("progressbar", { name: "Áo dài" })).toHaveAttribute("value", "13.3");
    fireEvent.click(screen.getByRole("tab", { name: "Hàng ít thuê" }));
    expect(await screen.findByText("Chưa từng thuê")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/Không có lượt thuê/), { target: { value: "60" } });
    await waitFor(() => expect(api.lastCall("GET", "/api/admin/reports/dead-stock")?.search).toContain("60"));
  });

  it("offers a retry when a report cannot be loaded", async () => {
    mockApi({});
    renderPage(<ReportsPage />);
    expect(await screen.findByRole("button", { name: /Thử lại/ })).toBeInTheDocument();
  });
});
