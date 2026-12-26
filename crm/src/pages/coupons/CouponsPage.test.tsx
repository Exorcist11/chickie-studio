import { fireEvent, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { mockApi } from "../../test/mockApi";
import { renderPage } from "../../test/renderPage";
import { CouponsPage } from "./CouponsPage";

const PATH = "/api/admin/coupons";
const coupon = {
  id: 1,
  code: "TET10",
  discountType: "PERCENTAGE",
  discountValue: 10,
  maxDiscountAmount: 50000,
  minOrderAmount: 0,
  usageLimit: 100,
  usedCount: 7,
  startDate: "2026-01-01T00:00:00",
  endDate: "2026-12-31T00:00:00",
  isActive: true,
};
const routes = { [`GET ${PATH}`]: [coupon], [`POST ${PATH}`]: coupon, [`PATCH ${PATH}/1/status`]: coupon };

describe("CouponsPage", () => {
  it("lists usage and turns a coupon off", async () => {
    const api = mockApi(routes);
    renderPage(<CouponsPage />);
    expect(await screen.findByText("7/100")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("switch", { name: "Bật hoặc tắt mã TET10" }));
    await waitFor(() => expect(api.lastCall("PATCH", `${PATH}/1/status`)?.body).toEqual({ isActive: false }));
  });

  it("validates and creates a coupon", async () => {
    const api = mockApi(routes);
    renderPage(<CouponsPage />);
    fireEvent.click(screen.getByRole("button", { name: "Tạo mã giảm giá" }));
    fireEvent.change(screen.getByLabelText("Mã"), { target: { value: "hè 1" } });
    fireEvent.change(screen.getByLabelText("Phần trăm giảm (%)"), { target: { value: "120" } });
    fireEvent.click(screen.getByRole("button", { name: "Lưu thay đổi" }));
    expect(screen.getByText(/Mã gồm 3 đến 50 ký tự/)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Mã"), { target: { value: "summer20" } });
    fireEvent.click(screen.getByRole("button", { name: "Lưu thay đổi" }));
    expect(screen.getByText("Phần trăm giảm tối đa là 100")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Phần trăm giảm (%)"), { target: { value: "20" } });
    fireEvent.click(screen.getByRole("button", { name: "Lưu thay đổi" }));
    await waitFor(() =>
      expect(api.lastCall("POST", PATH)?.body).toMatchObject({ code: "SUMMER20", discountType: "PERCENTAGE", discountValue: 20 })
    );
  });
});
