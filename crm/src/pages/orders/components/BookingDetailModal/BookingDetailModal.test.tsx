import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BookingDetailModal } from "./BookingDetailModal";
import { BookingResponse } from "../../../../types/booking";
import { AuthProvider } from "../../../../context/AuthContext";
import { paymentService } from "../../../../services/payment.service";
import "../../../../i18n";

vi.mock("../../../../services/payment.service", () => ({
  paymentService: {
    collectPayment: vi.fn(),
    getBookingPaymentSummary: vi.fn(),
    getDepositBalance: vi.fn().mockResolvedValue({
      bookingId: 1,
      bookingCode: "BK20261025-ABCD",
      bookingStatus: "RETURNED",
      totalDepositCollected: 500000,
      totalPreviousRefunded: 0,
      netAvailableRefund: 500000,
      customerName: "Trần Thu Hà",
    }),
    refundDeposit: vi.fn(),
    voidPayment: vi.fn(),
  },
}));

vi.mock("../../../../services/auth.service", () => ({
  authService: {
    refreshToken: vi.fn().mockRejectedValue(new Error("No auth")),
    getProfile: vi.fn().mockRejectedValue(new Error("No auth")),
    login: vi.fn(),
    logout: vi.fn(),
  },
}));

describe("BookingDetailModal", () => {
  let queryClient: QueryClient;

  const mockSummary = {
    bookingId: 1,
    bookingCode: "BK20261025-ABCD",
    bookingStatus: "PENDING",
    totalDepositPrice: 500000,
    paidDepositPrice: 0,
    remainingDepositPrice: 500000,
    isDepositPaidInFull: false,
    totalRentalPrice: 300000,
    paidRentalPrice: 0,
    remainingRentalPrice: 300000,
    isRentalPaidInFull: false,
    totalPaidAmount: 0,
    payments: [],
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(paymentService.getBookingPaymentSummary).mockResolvedValue(mockSummary);
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false, gcTime: 0 },
        mutations: { retry: false },
      },
    });
  });

  const renderWithProviders = (ui: React.ReactElement) => {
    return render(
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          {ui}
        </AuthProvider>
      </QueryClientProvider>
    );
  };

  const sampleBooking: BookingResponse = {
    id: 1,
    bookingCode: "BK20261025-ABCD",
    customerName: "Trần Thu Hà",
    customerPhone: "0987654321",
    deliveryMethod: "PICKUP_STORE",
    deliveryAddress: null,
    rentalStartDate: "2026-10-27",
    rentalEndDate: "2026-10-28",
    durationDays: 2,
    status: "PENDING",
    totalRentalPrice: 300000,
    totalDepositPrice: 500000,
    totalAmount: 800000,
    note: "Khách cần lấy đồ trước 9h sáng",
    createdAt: "2026-10-25T10:00:00",
    items: [
      {
        id: 10,
        productItemId: 100,
        productItemCode: "CK-DR-001-S-RED-01",
        productName: "Váy Dạ Hội Ruby",
        variantSize: "S",
        variantColor: "Đỏ Ruby",
        rentalStartDate: "2026-10-27",
        rentalEndDate: "2026-10-28",
        rentalPrice: 300000,
        depositPrice: 500000,
      },
    ],
    statusHistories: [
      {
        id: 1,
        fromStatus: null,
        toStatus: "PENDING",
        changedBy: "CUSTOMER",
        note: "Đặt trực tuyến",
        createdAt: "2026-10-25T10:00:00",
      },
    ],
  };

  it("renders booking details, items, timeline and actions", async () => {
    const onRequestStatusChange = vi.fn();
    const onClose = vi.fn();

    renderWithProviders(
      <BookingDetailModal
        open={true}
        booking={sampleBooking}
        onClose={onClose}
        onRequestStatusChange={onRequestStatusChange}
      />
    );

    // Code & customer
    expect(screen.getByText("BK20261025-ABCD")).toBeInTheDocument();
    expect(screen.getByText("Trần Thu Hà")).toBeInTheDocument();
    expect(screen.getByText("0987654321")).toBeInTheDocument();
    expect(screen.getByText("Khách cần lấy đồ trước 9h sáng")).toBeInTheDocument();

    // Items
    expect(screen.getByText("Váy Dạ Hội Ruby")).toBeInTheDocument();
    expect(screen.getByText("Size S")).toBeInTheDocument();
    expect(screen.getByText("Đỏ Ruby")).toBeInTheDocument();
    expect(screen.getByText(/CK-DR-001-S-RED-01/)).toBeInTheDocument();

    // Audit trail
    expect(screen.getByText(/CUSTOMER/)).toBeInTheDocument();
    expect(screen.getByText(/"Đặt trực tuyến"/)).toBeInTheDocument();

    // Actions for PENDING: approve & cancel
    const approveBtn = screen.getByRole("button", { name: /Duyệt đơn|Confirm|Xác nhận/i });
    expect(approveBtn).toBeInTheDocument();
    fireEvent.click(approveBtn);
    expect(onRequestStatusChange).toHaveBeenCalledWith("CONFIRMED");

    const cancelBtn = screen.getByRole("button", { name: /Hủy đơn|Cancel Order/i });
    expect(cancelBtn).toBeInTheDocument();
    fireEvent.click(cancelBtn);
    expect(onRequestStatusChange).toHaveBeenCalledWith("CANCELLED");
  });

  it("returns null when booking is null", () => {
    const { container } = renderWithProviders(
      <BookingDetailModal
        open={true}
        booking={null}
        onClose={vi.fn()}
        onRequestStatusChange={vi.fn()}
      />
    );
    expect(container.firstChild).toBeNull();
  });

  it("triggers clipboard copy on booking code", async () => {
    Object.assign(navigator, {
      clipboard: {
        writeText: vi.fn().mockResolvedValue(undefined),
      },
    });

    renderWithProviders(
      <BookingDetailModal
        open={true}
        booking={sampleBooking}
        onClose={vi.fn()}
        onRequestStatusChange={vi.fn()}
      />
    );

    const copyBtn = screen.getByLabelText("copy-booking-code");
    fireEvent.click(copyBtn);
    expect(navigator.clipboard.writeText).toHaveBeenCalledWith("BK20261025-ABCD");
  });

  it("renders hold deadline and calls onRequestExtendHold when extend button is clicked", () => {
    const handleExtendHold = vi.fn();
    const holdBooking: BookingResponse = {
      ...sampleBooking,
      status: "PENDING",
      holdExpiresAt: "2026-10-25T11:00:00",
      extensionCount: 1,
    };

    renderWithProviders(
      <BookingDetailModal
        open={true}
        booking={holdBooking}
        onClose={vi.fn()}
        onRequestStatusChange={vi.fn()}
        onRequestExtendHold={handleExtendHold}
      />
    );

    expect(screen.getByText(/1\/3/)).toBeInTheDocument();

    const extendBtn = screen.getByRole("button", { name: /Gia hạn|Extend/i });
    fireEvent.click(extendBtn);
    expect(handleExtendHold).toHaveBeenCalledWith(holdBooking);
  });

  it("disables extend hold button when extensionCount is 3", () => {
    const holdBooking: BookingResponse = {
      ...sampleBooking,
      status: "PENDING",
      holdExpiresAt: "2026-10-25T11:00:00",
      extensionCount: 3,
    };

    renderWithProviders(
      <BookingDetailModal
        open={true}
        booking={holdBooking}
        onClose={vi.fn()}
        onRequestStatusChange={vi.fn()}
        onRequestExtendHold={vi.fn()}
      />
    );

    expect(screen.getByText(/3\/3/)).toBeInTheDocument();
    const extendBtn = screen.getByRole("button", { name: /Gia hạn|Extend/i });
    expect(extendBtn).toBeDisabled();
  });

  it("renders payment summary section", async () => {
    renderWithProviders(
      <BookingDetailModal
        open={true}
        booking={sampleBooking}
        onClose={vi.fn()}
        onRequestStatusChange={vi.fn()}
      />
    );

    await waitFor(() => {
      expect(paymentService.getBookingPaymentSummary).toHaveBeenCalledWith(1);
    });

    await waitFor(() => {
      expect(screen.getByText(/Thanh Toán & Cọc/i)).toBeInTheDocument();
    });
  });

  it("renders refund deposit button when booking is RETURNED and opens refund modal", async () => {
    const returnedBooking: BookingResponse = {
      ...sampleBooking,
      status: "RETURNED",
    };

    renderWithProviders(
      <BookingDetailModal
        open={true}
        booking={returnedBooking}
        onClose={vi.fn()}
        onRequestStatusChange={vi.fn()}
      />
    );

    const refundBtn = screen.getByRole("button", { name: /Hoàn trả tiền cọc/i });
    expect(refundBtn).toBeInTheDocument();

    fireEvent.click(refundBtn);

    await waitFor(() => {
      expect(screen.getByText(/Hoàn Trả Tiền Cọc - BK20261025-ABCD/i)).toBeInTheDocument();
    });
  });
});
