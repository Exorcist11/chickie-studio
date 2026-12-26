import { fireEvent, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { mockApi, pageOf } from "../../test/mockApi";
import { renderPage } from "../../test/renderPage";
import { CustomersPage } from "./CustomersPage";

const auth = vi.hoisted(() => ({ role: "ROLE_ADMIN" }));
vi.mock("../../context/AuthContext", () => ({
  useAuth: () => ({ user: { role: auth.role }, hasRole: (roles: string | string[]) => [roles].flat().includes(auth.role) }),
}));

const customer = {
  id: 5,
  fullName: "Minh Thư",
  phone: "0901234567",
  email: null,
  isBlacklisted: false,
  totalOrders: 3,
  totalSpent: 900000,
  createdAt: "2026-01-01T00:00:00",
};
const detail = {
  ...customer,
  address: null,
  note: null,
  orders: [
    { bookingId: 9, bookingCode: "CK-009", status: "COMPLETED", rentalStartDate: "2026-01-02", rentalEndDate: "2026-01-03", totalRentalPrice: 100000, productNames: ["Váy lụa"] },
  ],
};
const routes = {
  "GET /api/admin/customers": pageOf([customer]),
  "GET /api/admin/customers/5": detail,
  "GET /api/admin/customers/5/notes": [{ id: 1, content: "Thích màu trắng", createdBy: "lan", createdAt: "2026-01-01T00:00:00" }],
  "PUT /api/admin/customers/5": detail,
  "POST /api/admin/customers/5/notes": {},
  "POST /api/admin/customers/5/blacklist": {},
};

const openDetail = async () => {
  fireEvent.click(await screen.findByRole("button", { name: "Xem chi tiết Minh Thư" }));
  await screen.findByText("CK-009");
};

describe("CustomersPage", () => {
  beforeEach(() => {
    auth.role = "ROLE_ADMIN";
  });

  it("filters by blacklist and searches", async () => {
    const api = mockApi(routes);
    renderPage(<CustomersPage />);
    fireEvent.click(screen.getByRole("tab", { name: "Danh sách đen" }));
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "thư" } });
    await waitFor(() => {
      const search = new URLSearchParams(api.lastCall("GET", "/api/admin/customers")?.search);
      expect(search.get("search")).toBe("thư");
      expect(search.get("blacklisted")).toBe("true");
    });
  });

  it("validates and saves customer details", async () => {
    const api = mockApi(routes);
    renderPage(<CustomersPage />);
    await openDetail();
    fireEvent.change(screen.getByLabelText("Số điện thoại"), { target: { value: "123" } });
    fireEvent.click(screen.getByRole("button", { name: "Lưu thay đổi" }));
    expect(screen.getByText("Số điện thoại không đúng định dạng")).toBeInTheDocument();
    expect(api.lastCall("PUT", "/api/admin/customers/5")).toBeUndefined();

    fireEvent.change(screen.getByLabelText("Số điện thoại"), { target: { value: "0912345678" } });
    fireEvent.click(screen.getByRole("button", { name: "Lưu thay đổi" }));
    await waitFor(() => expect(api.lastCall("PUT", "/api/admin/customers/5")?.body).toMatchObject({ phone: "0912345678" }));
  });

  it("adds notes and requires a real reason before blacklisting", async () => {
    const api = mockApi(routes);
    renderPage(<CustomersPage />);
    await openDetail();
    fireEvent.change(screen.getByLabelText("Viết ghi chú mới"), { target: { value: " Hay trả trễ " } });
    fireEvent.click(screen.getByRole("button", { name: "Thêm" }));
    await waitFor(() => expect(api.lastCall("POST", "/api/admin/customers/5/notes")?.body).toEqual({ content: "Hay trả trễ" }));

    fireEvent.click(screen.getByRole("button", { name: "Đưa vào danh sách đen" }));
    fireEvent.change(screen.getByLabelText("Lý do"), { target: { value: "ngắn" } });
    fireEvent.click(screen.getByRole("button", { name: "Xác nhận" }));
    expect(screen.getByText("Vui lòng nhập ít nhất 10 ký tự")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Lý do"), { target: { value: "Không trả đồ đã thuê" } });
    fireEvent.click(screen.getByRole("button", { name: "Xác nhận" }));
    await waitFor(() => expect(api.lastCall("POST", "/api/admin/customers/5/blacklist")?.body).toEqual({ reason: "Không trả đồ đã thuê" }));
  });

  it("does not let staff change the blacklist", async () => {
    auth.role = "ROLE_STAFF";
    mockApi(routes);
    renderPage(<CustomersPage />);
    await openDetail();
    expect(screen.queryByRole("button", { name: "Đưa vào danh sách đen" })).not.toBeInTheDocument();
  });
});
