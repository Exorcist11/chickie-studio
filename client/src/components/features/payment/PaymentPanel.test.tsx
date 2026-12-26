import * as React from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ShopSettingsProvider } from "@/components/providers/ShopSettingsProvider";
import { ApiError } from "@/lib/api/http";
import { createVnpayUrl, getVietQr } from "@/lib/api/payment";
import { DEFAULT_SHOP_SETTINGS } from "@/lib/api/settings";
import { mockVietQr } from "@/test/fixtures";
import { PaymentPanel } from "./PaymentPanel";

vi.mock("@/lib/api/payment", () => ({ getVietQr: vi.fn(), createVnpayUrl: vi.fn() }));

const renderPanel = (vnpayEnabled = false) =>
  render(
    <ShopSettingsProvider settings={{ ...DEFAULT_SHOP_SETTINGS, vnpayEnabled }}>
      <PaymentPanel bookingCode="BK1" />
    </ShopSettingsProvider>
  );

describe("PaymentPanel", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getVietQr).mockResolvedValue(mockVietQr);
  });

  it("hướng dẫn gọi tiệm khi chưa cấu hình ngân hàng, không bịa số tài khoản", async () => {
    vi.mocked(getVietQr).mockRejectedValue(new ApiError("", 404));
    renderPanel();
    expect(await screen.findByText(/chưa bật chuyển khoản trực tuyến/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Gọi tiệm: 0987.654.321" })).toBeInTheDocument();
  });

  it("hiện lỗi máy chủ và chỉ có nút VNPay khi được bật", async () => {
    vi.mocked(getVietQr).mockRejectedValue(new ApiError("Đơn đã hoàn tất", 400));
    renderPanel();
    expect(await screen.findByText("Đơn đã hoàn tất")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /VNPay/ })).not.toBeInTheDocument();
  });

  it("dùng đúng loại thanh toán của mã QR khi mở VNPay và báo lỗi", async () => {
    const user = userEvent.setup();
    vi.mocked(getVietQr).mockResolvedValue({ ...mockVietQr, paymentType: "RENTAL_FEE" });
    vi.mocked(createVnpayUrl).mockRejectedValue(new ApiError("", 0));
    renderPanel(true);
    expect(await screen.findByText(/Tiền thuê cần chuyển/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Thanh toán qua VNPay" }));
    expect(createVnpayUrl).toHaveBeenCalledWith("BK1", "RENTAL_FEE");
    expect(await screen.findByText(/Không mở được trang VNPay/)).toBeInTheDocument();
  });
});
