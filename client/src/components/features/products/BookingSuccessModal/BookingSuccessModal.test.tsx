import * as React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { axe } from "vitest-axe";
import { BookingSuccessModal } from "./BookingSuccessModal";
import { BookingResponse } from "@/types/booking";

const mockPush = vi.fn();
vi.mock("@/i18n/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
  }),
}));

vi.mock("@/lib/api/payment", async () => {
  const { mockVietQr } = await import("@/test/fixtures");
  return { getVietQr: vi.fn().mockResolvedValue(mockVietQr), createVnpayUrl: vi.fn() };
});

const mockBooking: BookingResponse = {
  id: 1,
  bookingCode: "BK20261025-MODAL",
  customerName: "Nguyễn Dũng",
  customerPhone: "0919362514",
  deliveryMethod: "PICKUP_STORE",
  rentalStartDate: "2026-12-30",
  rentalEndDate: "2026-12-31",
  durationDays: 1,
  status: "PENDING",
  totalRentalPrice: 270000,
  totalDepositPrice: 1800000,
  totalAmount: 2070000,
  createdAt: "2026-10-25T08:00:00Z",
  items: [
    {
      id: 10,
      variantId: 701,
      productName: "Combo Máy ảnh Sony A6400 kèm lens",
      rentalStartDate: "2026-12-30",
      rentalEndDate: "2026-12-31",
      rentalPrice: 270000,
      depositPrice: 1800000,
    },
  ],
};

describe("BookingSuccessModal Component", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("does not render when isOpen is false or booking is null", () => {
    const { rerender } = render(
      <BookingSuccessModal
        isOpen={false}
        onClose={vi.fn()}
        booking={mockBooking}
      />
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    rerender(
      <BookingSuccessModal
        isOpen={true}
        onClose={vi.fn()}
        booking={null}
      />
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("renders booking details, customer, pricing and bank transfer info", async () => {
    render(
      <BookingSuccessModal
        isOpen={true}
        onClose={vi.fn()}
        booking={mockBooking}
        productName="Combo Máy ảnh Sony A6400 kèm lens"
        pillar="CAMERA"
      />
    );

    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Đặt Thuê Thiết Bị Thành Công!" })
    ).toBeInTheDocument();
    expect(screen.getByText("BK20261025-MODAL")).toBeInTheDocument();
    expect(screen.getByText("Nguyễn Dũng - 0919362514")).toBeInTheDocument();
    expect(screen.getByText("1.800.000đ")).toBeInTheDocument();
    expect(await screen.findByText("0000111122")).toBeInTheDocument();
    expect(screen.getByAltText("Mã VietQR thanh toán")).toBeInTheDocument();
  });

  it("calls onClose when clicking close button or pressing Escape", async () => {
    const user = userEvent.setup();
    const handleClose = vi.fn();

    render(
      <BookingSuccessModal
        isOpen={true}
        onClose={handleClose}
        booking={mockBooking}
      />
    );

    const closeBtn = screen.getByRole("button", { name: "Đóng hộp thoại" });
    await user.click(closeBtn);
    expect(handleClose).toHaveBeenCalledTimes(1);

    await user.keyboard("{Escape}");
    expect(handleClose).toHaveBeenCalledTimes(2);
  });

  it("navigates to invoice receipt page and closes modal when clicking 'Xem hóa đơn chi tiết'", async () => {
    const user = userEvent.setup();
    const handleClose = vi.fn();

    render(
      <BookingSuccessModal
        isOpen={true}
        onClose={handleClose}
        booking={mockBooking}
      />
    );

    const viewReceiptBtn = screen.getByRole("button", {
      name: /Xem hóa đơn chi tiết/i,
    });
    await user.click(viewReceiptBtn);

    expect(handleClose).toHaveBeenCalled();
    expect(mockPush).toHaveBeenCalledWith("/booking/success/BK20261025-MODAL");
  });

  it("copies booking code, bank account and transfer note to clipboard", async () => {
    const user = userEvent.setup();
    const writeTextSpy = vi
      .spyOn(navigator.clipboard, "writeText")
      .mockResolvedValue();

    render(
      <BookingSuccessModal
        isOpen={true}
        onClose={vi.fn()}
        booking={mockBooking}
      />
    );

    const copyCodeBtn = screen.getByTitle("Sao chép mã");
    await user.click(copyCodeBtn);
    expect(writeTextSpy).toHaveBeenCalledWith("BK20261025-MODAL");

    const copyBankBtn = await screen.findByRole("button", {
      name: "Sao chép số tài khoản",
    });
    await user.click(copyBankBtn);
    expect(writeTextSpy).toHaveBeenCalledWith("0000111122");

    const copyNoteBtn = screen.getByTitle("Sao chép nội dung chuyển khoản");
    await user.click(copyNoteBtn);
    expect(writeTextSpy).toHaveBeenCalledWith("CHICKIE BK20261110-8888 5678");
  });

  it("has no accessibility violations", async () => {
    const { container } = render(
      <BookingSuccessModal
        isOpen={true}
        onClose={vi.fn()}
        booking={mockBooking}
      />
    );

    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });

  it("renders countdown timer when holdExpiresAt is provided", () => {
    const bookingWithHold: BookingResponse = {
      ...mockBooking,
      holdExpiresAt: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
    };

    render(
      <BookingSuccessModal
        isOpen={true}
        onClose={vi.fn()}
        booking={bookingWithHold}
      />
    );

    expect(screen.getByRole("timer")).toBeInTheDocument();
  });

  it("disables QR and shows rebook button when booking is expired/cancelled", async () => {
    const user = userEvent.setup();
    const handleClose = vi.fn();
    const cancelledBooking: BookingResponse = {
      ...mockBooking,
      status: "CANCELLED",
      holdExpiresAt: new Date(Date.now() - 1000).toISOString(),
    };

    render(
      <BookingSuccessModal
        isOpen={true}
        onClose={handleClose}
        booking={cancelledBooking}
      />
    );

    expect(screen.getByText("Đơn hàng đã hết hạn giữ chỗ")).toBeInTheDocument();
    expect(screen.queryByTestId("payment-panel")).not.toBeInTheDocument();

    const rebookBtn = screen.getByRole("button", { name: "Đặt lại mẫu này" });
    expect(rebookBtn).toBeInTheDocument();
    await user.click(rebookBtn);

    expect(handleClose).toHaveBeenCalled();
    expect(mockPush).toHaveBeenCalledWith("/products");
  });

  it("renders with customer email and ship-to-address delivery method", () => {
    const bookingWithEmailAndShip: BookingResponse = {
      ...mockBooking,
      customerEmail: "khachhang@example.com",
      deliveryMethod: "SHIP_TO_ADDRESS",
      deliveryAddress: "456 Kim Mã, Ba Đình, Hà Nội",
    };

    render(
      <BookingSuccessModal
        isOpen={true}
        onClose={vi.fn()}
        booking={bookingWithEmailAndShip}
      />
    );

    expect(screen.getAllByText(/khachhang@example\.com/).length).toBe(2);
    expect(screen.getByText(/Giao hàng tận nơi: 456 Kim Mã/i)).toBeInTheDocument();
    expect(screen.getByText(/Hóa đơn điện tử & mã VietQR đã được gửi tự động/i)).toBeInTheDocument();
  });

  it("handles ship to address without specific address and handles clipboard failure", async () => {
    const user = userEvent.setup();
    vi.spyOn(navigator.clipboard, "writeText").mockRejectedValue(new Error("Clipboard denied"));

    const shipNoAddress: BookingResponse = {
      ...mockBooking,
      deliveryMethod: "SHIP_TO_ADDRESS",
      deliveryAddress: "",
    };

    render(
      <BookingSuccessModal
        isOpen={true}
        onClose={vi.fn()}
        booking={shipNoAddress}
      />
    );

    expect(screen.getByText("Giao hàng tận nơi")).toBeInTheDocument();

    const copyCodeBtn = screen.getByTitle("Sao chép mã");
    await user.click(copyCodeBtn); // Should catch error silently
  });
});
