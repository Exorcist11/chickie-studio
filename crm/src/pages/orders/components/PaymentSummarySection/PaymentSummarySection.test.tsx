import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { PaymentSummarySection } from "./PaymentSummarySection";
import * as AuthContextModule from "../../../../context/AuthContext";
import { AuthUser } from "../../../../types/auth";
import { paymentService } from "../../../../services/payment.service";
import { BookingPaymentSummaryResponse, PaymentResponse } from "../../../../types/payment";
import "../../../../i18n";

vi.mock("../../../../services/payment.service", () => ({
  paymentService: {
    getBookingPaymentSummary: vi.fn(),
  },
}));

describe("PaymentSummarySection", () => {
  let queryClient: QueryClient;

  const mockAdminUser: AuthUser = {
    id: 1,
    username: "admin",
    email: "admin@chickie.vn",
    fullName: "Admin Chickie",
    role: "ROLE_ADMIN",
    status: "ACTIVE",
  };

  const mockStaffUser: AuthUser = {
    id: 2,
    username: "staff",
    email: "staff@chickie.vn",
    fullName: "Staff Chickie",
    role: "ROLE_STAFF",
    status: "ACTIVE",
  };

  const samplePayment: PaymentResponse = {
    id: 201,
    paymentCode: "PAY-20261101-ABCD",
    bookingId: 10,
    bookingCode: "BK-20261101-0001",
    transactionType: "DEPOSIT",
    paymentMethod: "CASH",
    amount: 500000,
    status: "SUCCESS",
    createdBy: "admin",
    createdAt: "2026-11-01T10:00:00",
  };

  const sampleSummary: BookingPaymentSummaryResponse = {
    bookingId: 10,
    bookingCode: "BK-20261101-0001",
    bookingStatus: "PENDING",
    totalDepositPrice: 500000,
    paidDepositPrice: 500000,
    remainingDepositPrice: 0,
    isDepositPaidInFull: true,
    totalRentalPrice: 300000,
    paidRentalPrice: 150000,
    remainingRentalPrice: 150000,
    isRentalPaidInFull: false,
    totalPaidAmount: 650000,
    payments: [samplePayment],
  };

  beforeEach(() => {
    vi.clearAllMocks();
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false, gcTime: 0 },
      },
    });
  });

  const renderComponent = (
    user: AuthUser | null = mockAdminUser,
    summaryData: BookingPaymentSummaryResponse | null = sampleSummary,
    bookingStatus = "PENDING",
    extraProps = {}
  ) => {
    vi.spyOn(AuthContextModule, "useAuth").mockReturnValue({
      user,
      isAuthenticated: !!user,
      isLoading: false,
      login: vi.fn(),
      logout: vi.fn(),
      hasRole: (role) => {
        if (!user) return false;
        return Array.isArray(role) ? role.includes(user.role) : user.role === role;
      },
    });

    if (summaryData) {
      vi.mocked(paymentService.getBookingPaymentSummary).mockResolvedValue(summaryData);
    }

    const defaultProps = {
      bookingId: 10,
      bookingCode: "BK-20261101-0001",
      bookingStatus,
      onOpenCollectModal: vi.fn(),
      onOpenVoidModal: vi.fn(),
      ...extraProps,
    };

    return {
      ...render(
        <QueryClientProvider client={queryClient}>
          <PaymentSummarySection {...defaultProps} />
        </QueryClientProvider>
      ),
      props: defaultProps,
    };
  };

  it("renders summary details with paid deposit and partial rental fee", async () => {
    renderComponent(mockAdminUser, sampleSummary);

    expect(await screen.findByText(/Thanh Toán & Cọc/i)).toBeInTheDocument();
    expect(screen.getByText(/650.000/)).toBeInTheDocument();

    // Deposit full
    expect(screen.getByText("Đã thu đủ 100%")).toBeInTheDocument();

    // Rental partial
    expect(screen.getByText(/Thu 1 phần \(50%\)/)).toBeInTheDocument();

    // Rental collect button should be visible because rental is not paid in full
    const collectRentalBtn = screen.getByRole("button", { name: /Thu tiền thuê/i });
    expect(collectRentalBtn).toBeInTheDocument();
  });

  it("calls onOpenCollectModal with RENTAL_FEE when clicking collect rental", async () => {
    const { props } = renderComponent(mockAdminUser, sampleSummary);

    const collectRentalBtn = await screen.findByRole("button", { name: /Thu tiền thuê/i });
    fireEvent.click(collectRentalBtn);

    expect(props.onOpenCollectModal).toHaveBeenCalledWith("RENTAL_FEE");
  });

  it("calls onOpenCollectModal with DEPOSIT when deposit is not full", async () => {
    const unpaidDepositSummary: BookingPaymentSummaryResponse = {
      ...sampleSummary,
      isDepositPaidInFull: false,
      paidDepositPrice: 0,
      remainingDepositPrice: 500000,
    };

    const { props } = renderComponent(mockAdminUser, unpaidDepositSummary);

    const collectDepositBtn = await screen.findByRole("button", { name: /Thu tiền cọc/i });
    fireEvent.click(collectDepositBtn);

    expect(props.onOpenCollectModal).toHaveBeenCalledWith("DEPOSIT");
  });

  it("renders transaction history and handles void click for ADMIN", async () => {
    const { props } = renderComponent(mockAdminUser, sampleSummary, "PENDING");

    expect(await screen.findByText("PAY-20261101-ABCD")).toBeInTheDocument();
    expect(screen.getByText("Tiền mặt tại quầy")).toBeInTheDocument();

    const voidBtn = screen.getByRole("button", { name: /Hủy phiếu/i });
    expect(voidBtn).toBeInTheDocument();

    fireEvent.click(voidBtn);
    expect(props.onOpenVoidModal).toHaveBeenCalledWith(samplePayment);
  });

  it("does not render void button when user is STAFF", async () => {
    renderComponent(mockStaffUser, sampleSummary, "PENDING");

    expect(await screen.findByText("PAY-20261101-ABCD")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Hủy phiếu/i })).not.toBeInTheDocument();
  });

  it("does not render void button when booking is DELIVERED", async () => {
    renderComponent(mockAdminUser, sampleSummary, "DELIVERED");

    expect(await screen.findByText("PAY-20261101-ABCD")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Hủy phiếu/i })).not.toBeInTheDocument();
  });

  it("renders empty history message when payments list is empty", async () => {
    const emptyPaymentsSummary: BookingPaymentSummaryResponse = {
      ...sampleSummary,
      payments: [],
    };

    renderComponent(mockAdminUser, emptyPaymentsSummary);

    expect(await screen.findByText("Chưa có giao dịch thanh toán nào")).toBeInTheDocument();
  });

  it("renders refund button when bookingStatus is RETURNED and calls onOpenRefundModal", async () => {
    const onOpenRefundModal = vi.fn();
    renderComponent(mockStaffUser, sampleSummary, "RETURNED", { onOpenRefundModal });

    const refundBtn = await screen.findByRole("button", { name: /Hoàn trả tiền cọc/i });
    expect(refundBtn).toBeInTheDocument();

    fireEvent.click(refundBtn);
    expect(onOpenRefundModal).toHaveBeenCalled();
  });

  it("allows ADMIN to void REFUND transaction even if booking is COMPLETED (BR-08)", async () => {
    const refundPayment: PaymentResponse = {
      ...samplePayment,
      id: 301,
      transactionType: "REFUND",
      amount: 500000,
    };
    const completedSummary: BookingPaymentSummaryResponse = {
      ...sampleSummary,
      bookingStatus: "COMPLETED",
      payments: [refundPayment],
    };

    const { props } = renderComponent(mockAdminUser, completedSummary, "COMPLETED");

    const voidBtn = await screen.findByRole("button", { name: /Hủy phiếu/i });
    expect(voidBtn).toBeInTheDocument();

    fireEvent.click(voidBtn);
    expect(props.onOpenVoidModal).toHaveBeenCalledWith(refundPayment);
  });
});
