import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import * as bookingApi from "@/lib/api/booking";
import { ApiError } from "@/lib/api/http";
import { getVietQr } from "@/lib/api/payment";
import { mockBooking, mockVietQr } from "@/test/fixtures";
import { BookingResponse } from "@/types/booking";
import { BookingSuccessClientPage } from "./BookingSuccessClientPage";

const search = vi.hoisted(() => ({ query: "" }));

vi.mock("next/navigation", () => ({
  useParams: () => ({ code: "BK20261110-8888" }),
  useSearchParams: () => new URLSearchParams(search.query),
  usePathname: () => "/",
  useRouter: () => ({ push: vi.fn() }),
}));
vi.mock("@/lib/api/payment", () => ({ getVietQr: vi.fn(), createVnpayUrl: vi.fn() }));

const renderWith = async (changes: Partial<BookingResponse> = {}) => {
  vi.spyOn(bookingApi, "getBookingByCode").mockResolvedValue({ ...mockBooking, ...changes });
  const view = render(<BookingSuccessClientPage />);
  await screen.findByText("Biên Nhận Giữ Đồ Chickie Studio");
  return view;
};

describe("BookingSuccessClientPage", () => {
  beforeEach(() => {
    search.query = "";
    vi.mocked(getVietQr).mockResolvedValue(mockVietQr);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("hiện trạng thái đang tải", () => {
    vi.spyOn(bookingApi, "getBookingByCode").mockReturnValue(new Promise(() => {}));
    render(<BookingSuccessClientPage />);
    expect(screen.getAllByText("Đang tải hóa đơn đơn hàng...").length).toBeGreaterThan(0);
  });

  it("hiện đơn và thông tin chuyển khoản do máy chủ trả về", async () => {
    await renderWith();
    expect(screen.getByText("BK20261110-8888")).toBeInTheDocument();
    expect(screen.getByText("Nguyễn Văn A")).toBeInTheDocument();
    expect(await screen.findByAltText("Mã VietQR thanh toán")).toHaveAttribute(
      "src",
      mockVietQr.qrImageUrl
    );
    expect(screen.getByText("0000111122")).toBeInTheDocument();
  });

  it("phóng to và đóng mã QR", async () => {
    const user = userEvent.setup();
    await renderWith();
    await user.click(await screen.findByRole("button", { name: "Phóng to mã QR" }));
    expect(screen.getByAltText("Mã VietQR phóng to")).toBeInTheDocument();
    await user.keyboard("{Escape}");
    await waitFor(() =>
      expect(screen.queryByAltText("Mã VietQR phóng to")).not.toBeInTheDocument()
    );
  });

  it("báo không tìm thấy đơn", async () => {
    vi.spyOn(bookingApi, "getBookingByCode").mockRejectedValue(
      new ApiError("Không tìm thấy đơn hàng", 404)
    );
    render(<BookingSuccessClientPage />);
    expect(await screen.findByText("Không Tìm Thấy Đơn Đặt Thuê")).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("Không tìm thấy đơn hàng");
  });

  it("đếm ngược thời gian giữ chỗ", async () => {
    await renderWith({ holdExpiresAt: new Date(Date.now() + 5_400_000).toISOString() });
    expect(screen.getByRole("timer")).toBeInTheDocument();
  });

  it("ẩn thanh toán khi đơn đã hủy", async () => {
    await renderWith({ status: "CANCELLED" });
    expect(screen.getByText("Đơn hàng không còn hiệu lực")).toBeInTheDocument();
    expect(screen.queryByTestId("payment-panel")).not.toBeInTheDocument();
  });

  it("hiện đã nhận cọc, ưu đãi sinh viên, combo và địa chỉ giao", async () => {
    await renderWith({
      status: "DEPOSITED",
      isStudentDiscount: true,
      discountAmount: 50000,
      comboName: "Combo Tết",
      customerEmail: "a@example.com",
      deliveryMethod: "SHIP_TO_ADDRESS",
      deliveryAddress: "456 Kim Mã",
    });
    expect(screen.getByText("Tiệm đã nhận tiền cọc của bạn.")).toBeInTheDocument();
    expect(screen.getByText(/Nhớ mang thẻ học sinh/)).toBeInTheDocument();
    expect(screen.getByText("Combo: Combo Tết")).toBeInTheDocument();
    expect(screen.getByText(/456 Kim Mã/)).toBeInTheDocument();
  });

  it("tải lại đơn sau khi khách quay về từ VNPay", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    search.query = "payment=success";
    await renderWith();
    expect(screen.getByText(/Thanh toán thành công/)).toBeInTheDocument();
    await act(() => vi.advanceTimersByTimeAsync(4000));
    expect(bookingApi.getBookingByCode).toHaveBeenCalledTimes(2);
  });

  it("báo thanh toán VNPay thất bại", async () => {
    search.query = "payment=failed";
    await renderWith({ discountAmount: 20000, couponCode: "WELCOME10" });
    expect(screen.getByText(/Thanh toán chưa thành công/)).toBeInTheDocument();
    expect(screen.getByText("Mã giảm giá WELCOME10")).toBeInTheDocument();
  });

  it("đạt chuẩn trợ năng", async () => {
    const { container } = await renderWith();
    await screen.findByAltText("Mã VietQR thanh toán");
    expect(await axe(container.querySelector("main") as HTMLElement)).toHaveNoViolations();
  });
});
