import { describe, it, expect, vi, beforeEach } from "vitest";
import { paymentService } from "./payment.service";
import { apiClient } from "./apiClient";
import {
  BookingPaymentSummaryResponse,
  CollectPaymentInput,
  DepositBalanceResponse,
  PaymentResponse,
  RefundPaymentInput,
  RefundPaymentResponse,
  VoidPaymentInput,
} from "../types/payment";

vi.mock("./apiClient", () => ({
  apiClient: {
    get: vi.fn(),
    post: vi.fn(),
  },
}));

describe("paymentService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const mockPaymentResponse: PaymentResponse = {
    id: 1,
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

  const mockSummaryResponse: BookingPaymentSummaryResponse = {
    bookingId: 10,
    bookingCode: "BK-20261101-0001",
    bookingStatus: "PENDING",
    totalRentalPrice: 300000,
    paidRentalPrice: 0,
    remainingRentalPrice: 300000,
    isRentalPaidInFull: false,
    totalDepositPrice: 500000,
    paidDepositPrice: 500000,
    remainingDepositPrice: 0,
    isDepositPaidInFull: true,
    totalPaidAmount: 500000,
    payments: [mockPaymentResponse],
  };

  it("collectPayment calls POST /api/admin/payments/collect and returns payment", async () => {
    const input: CollectPaymentInput = {
      bookingId: 10,
      transactionType: "DEPOSIT",
      paymentMethod: "CASH",
      amount: 500000,
      note: "Thu tien mat",
    };

    vi.mocked(apiClient.post).mockResolvedValueOnce({
      code: 200,
      message: "Thành công",
      data: mockPaymentResponse,
      timestamp: "2026-11-01T10:00:00",
    });

    const result = await paymentService.collectPayment(input);

    expect(apiClient.post).toHaveBeenCalledWith("/api/admin/payments/collect", input);
    expect(result).toEqual(mockPaymentResponse);
  });

  it("getBookingPaymentSummary calls GET /api/admin/payments/booking/{bookingId}", async () => {
    vi.mocked(apiClient.get).mockResolvedValueOnce({
      code: 200,
      message: "Thành công",
      data: mockSummaryResponse,
      timestamp: "2026-11-01T10:00:00",
    });

    const result = await paymentService.getBookingPaymentSummary(10);

    expect(apiClient.get).toHaveBeenCalledWith("/api/admin/payments/booking/10");
    expect(result).toEqual(mockSummaryResponse);
  });

  it("voidPayment calls POST /api/admin/payments/{paymentId}/void", async () => {
    const voidInput: VoidPaymentInput = {
      reason: "Khách hủy cọc nhập nhầm",
    };

    const voidedPayment: PaymentResponse = {
      ...mockPaymentResponse,
      status: "VOID",
      voidReason: "Khách hủy cọc nhập nhầm",
      voidedBy: "admin",
      voidedAt: "2026-11-01T11:00:00",
    };

    vi.mocked(apiClient.post).mockResolvedValueOnce({
      code: 200,
      message: "Thành công",
      data: voidedPayment,
      timestamp: "2026-11-01T11:00:00",
    });

    const result = await paymentService.voidPayment(1, voidInput);

    expect(apiClient.post).toHaveBeenCalledWith("/api/admin/payments/1/void", voidInput);
    expect(result).toEqual(voidedPayment);
  });

  it("getDepositBalance calls GET /api/admin/payments/deposit-balance/{bookingId}", async () => {
    const mockBalance: DepositBalanceResponse = {
      bookingId: 10,
      bookingCode: "BK-20261101-0001",
      bookingStatus: "RETURNED",
      totalDepositCollected: 1000000,
      totalPreviousRefunded: 0,
      netAvailableRefund: 1000000,
      customerName: "Nguyen Van A",
    };

    vi.mocked(apiClient.get).mockResolvedValueOnce({
      code: 200,
      message: "Thành công",
      data: mockBalance,
      timestamp: "2026-11-01T10:00:00",
    });

    const result = await paymentService.getDepositBalance(10);

    expect(apiClient.get).toHaveBeenCalledWith("/api/admin/payments/deposit-balance/10");
    expect(result).toEqual(mockBalance);
  });

  it("refundDeposit calls POST /api/admin/payments/refund", async () => {
    const refundInput: RefundPaymentInput = {
      bookingId: 10,
      refundAmount: 850000,
      deductionAmount: 150000,
      deductionReason: "Do vay",
      paymentMethod: "BANK_TRANSFER",
      bankName: "Techcombank",
      bankAccountNumber: "1903123456",
      bankAccountHolder: "NGUYEN VAN A",
    };

    const mockRefundResponse: RefundPaymentResponse = {
      paymentId: 99,
      paymentCode: "PAY-20261101-REF",
      bookingId: 10,
      bookingCode: "BK-20261101-0001",
      transactionType: "REFUND",
      paymentMethod: "BANK_TRANSFER",
      amount: 850000,
      status: "SUCCESS",
      bookingStatus: "COMPLETED",
      refundedAt: "2026-11-01T11:00:00",
    };

    vi.mocked(apiClient.post).mockResolvedValueOnce({
      code: 200,
      message: "Thành công",
      data: mockRefundResponse,
      timestamp: "2026-11-01T11:00:00",
    });

    const result = await paymentService.refundDeposit(refundInput);

    expect(apiClient.post).toHaveBeenCalledWith("/api/admin/payments/refund", refundInput);
    expect(result).toEqual(mockRefundResponse);
  });
});
