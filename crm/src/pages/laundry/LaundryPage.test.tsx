import { fireEvent, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { mockApi } from "../../test/mockApi";
import { renderPage } from "../../test/renderPage";
import { LaundryPage } from "./LaundryPage";

const auth = vi.hoisted(() => ({ role: "ROLE_ADMIN" }));
vi.mock("../../context/AuthContext", () => ({
  useAuth: () => ({ user: { role: auth.role }, hasRole: (roles: string | string[]) => [roles].flat().includes(auth.role) }),
}));

const BASE = "/api/admin/laundry-maintenance";
const task = {
  id: 4,
  itemId: 1,
  barcode: "VL-01",
  productName: "Váy lụa",
  variantName: "M / Trắng",
  taskType: "LAUNDRY_IN_HOUSE",
  expectedReadyDate: "2020-01-01",
  cost: 0,
  status: "IN_PROGRESS",
  nextBooking: { bookingCode: "CK-010", rentalStartDate: "2026-12-27", hoursUntilStart: 10, isUrgent: true },
};
const routes = {
  [`GET ${BASE}/queue`]: [task],
  [`GET ${BASE}/summary`]: { inLaundry: 6, inMaintenance: 0, urgent: 1, completedThisWeek: 0 },
  [`POST ${BASE}/4/complete`]: {},
  [`POST ${BASE}/4/retire`]: {},
  [`POST ${BASE}/4/transfer-repair`]: {},
  [`POST ${BASE}/send-vendor`]: {},
  [`PATCH ${BASE}/4`]: {},
};

describe("LaundryPage", () => {
  beforeEach(() => {
    auth.role = "ROLE_ADMIN";
  });

  it("warns about items needed for an upcoming rental and filters by task", async () => {
    const api = mockApi(routes);
    renderPage(<LaundryPage />);
    expect(await screen.findByText(/CK-010/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("tab", { name: "Giặt ủi" }));
    await waitFor(() => expect(api.lastCall("GET", `${BASE}/queue`)?.search).toBe("?taskType=LAUNDRY"));
  });

  it("completes without a note but needs a description to transfer or retire", async () => {
    const api = mockApi(routes);
    renderPage(<LaundryPage />);
    fireEvent.click(await screen.findByRole("button", { name: "Đã xong" }));
    fireEvent.click(screen.getByRole("button", { name: "Xác nhận" }));
    await waitFor(() => expect(api.lastCall("POST", `${BASE}/4/complete`)).toBeDefined());

    for (const [action, path] of [["Chuyển sửa chữa", "transfer-repair"], ["Thanh lý", "retire"]]) {
      await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
      fireEvent.click(screen.getByRole("button", { name: action }));
      fireEvent.click(screen.getByRole("button", { name: "Xác nhận" }));
      expect(api.lastCall("POST", `${BASE}/4/${path}`)).toBeUndefined();
      fireEvent.change(screen.getByRole("textbox"), { target: { value: "Rách tà" } });
      fireEvent.click(screen.getByRole("button", { name: "Xác nhận" }));
      await waitFor(() => expect(api.lastCall("POST", `${BASE}/4/${path}`)?.body).toEqual({ issueDescription: "Rách tà" }));
    }
  });

  it("sends an item to a vendor and updates its cost", async () => {
    const api = mockApi(routes);
    renderPage(<LaundryPage />);
    fireEvent.click(await screen.findByRole("button", { name: "Gửi đơn vị ngoài" }));
    fireEvent.click(screen.getByRole("button", { name: "Lưu thay đổi" }));
    expect(screen.getByText("Vui lòng nhập thông tin này")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Tên đơn vị nhận"), { target: { value: "Tiệm Sạch" } });
    fireEvent.click(screen.getByRole("button", { name: "Lưu thay đổi" }));
    await waitFor(() => expect(api.lastCall("POST", `${BASE}/send-vendor`)?.body).toMatchObject({ logId: 4, vendorName: "Tiệm Sạch" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    fireEvent.click(screen.getByRole("button", { name: "Chỉnh sửa" }));
    fireEvent.change(screen.getByLabelText("Ngày dự kiến xong"), { target: { value: "2026-12-30" } });
    fireEvent.click(screen.getByRole("button", { name: "Lưu thay đổi" }));
    await waitFor(() => expect(api.lastCall("PATCH", `${BASE}/4`)?.body).toMatchObject({ expectedReadyDate: "2026-12-30" }));
  });

  it("hides retiring from staff", async () => {
    auth.role = "ROLE_STAFF";
    mockApi(routes);
    renderPage(<LaundryPage />);
    await screen.findByText(/CK-010/);
    expect(screen.queryByRole("button", { name: "Thanh lý" })).not.toBeInTheDocument();
  });
});
