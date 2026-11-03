import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  useBookingPaymentSummaryQuery,
  useDepositBalanceQuery,
  useCollectPaymentMutation,
  useRefundDepositMutation,
  useVoidPaymentMutation,
} from "./usePayment";
import { paymentService } from "../../services/payment.service";
import { paymentKeys } from "./paymentKeys";
import { bookingKeys } from "./bookingKeys";
import {
  BookingPaymentSummaryResponse,
  CollectPaymentInput,
  DepositBalanceResponse,
  PaymentResponse,
  RefundPaymentInput,
  RefundPaymentResponse,
  VoidPaymentInput,
} from "../../types/payment";

vi.mock("../../services/payment.service", () => ({
  paymentService: {
    getBookingPaymentSummary: vi.fn(),
    getDepositBalance: vi.fn(),
    collectPayment: vi.fn(),
    refundDeposit: vi.fn(),
    voidPayment: vi.fn(),
  },
}));

describe("usePayment hooks", () => {
  let queryClient: QueryClient;

  const mockPayment: PaymentResponse = {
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

  const mockSummary: BookingPaymentSummaryResponse = {
    bookingId: 10,
    bookingCode: "BK-20261101-0001",
    bookingStatus: "PENDING",
    totalDepositPrice: 500000,
    paidDepositPrice: 500000,
    remainingDepositPrice: 0,
    isDepositPaidInFull: true,
    totalRentalPrice: 300000,
    paidRentalPrice: 0,
    remainingRentalPrice: 300000,
    isRentalPaidInFull: false,
    totalPaidAmount: 500000,
    payments: [mockPayment],
  };

  beforeEach(() => {
    vi.clearAllMocks();
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    });
  });

  const createWrapper = () => {
    return ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
  };

  it("useBookingPaymentSummaryQuery fetches summary when enabled", async () => {
    vi.mocked(paymentService.getBookingPaymentSummary).mockResolvedValueOnce(mockSummary);

    const { result } = renderHook(() => useBookingPaymentSummaryQuery(10), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });

    expect(result.current.data).toEqual(mockSummary);
    expect(paymentService.getBookingPaymentSummary).toHaveBeenCalledWith(10);
  });

  it("useCollectPaymentMutation calls collectPayment and invalidates caches", async () => {
    vi.mocked(paymentService.collectPayment).mockResolvedValueOnce(mockPayment);
    const invalidateSpy = vi.spyOn(queryClient, "invalidateQueries");

    const { result } = renderHook(() => useCollectPaymentMutation(), {
      wrapper: createWrapper(),
    });

    const input: CollectPaymentInput = {
      bookingId: 10,
      transactionType: "DEPOSIT",
      paymentMethod: "CASH",
      amount: 500000,
    };

    await result.current.mutateAsync(input);

    expect(paymentService.collectPayment).toHaveBeenCalledWith(input);
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: paymentKeys.summary(10) });
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: bookingKeys.all });
  });

  it("useVoidPaymentMutation calls voidPayment and invalidates caches", async () => {
    const voidedPayment: PaymentResponse = {
      ...mockPayment,
      status: "VOID",
      voidReason: "Hủy nhầm",
    };
    vi.mocked(paymentService.voidPayment).mockResolvedValueOnce(voidedPayment);
    const invalidateSpy = vi.spyOn(queryClient, "invalidateQueries");

    const { result } = renderHook(() => useVoidPaymentMutation(10), {
      wrapper: createWrapper(),
    });

    const voidInput: VoidPaymentInput = { reason: "Hủy nhầm" };
    await result.current.mutateAsync({ paymentId: 1, data: voidInput });

    expect(paymentService.voidPayment).toHaveBeenCalledWith(1, voidInput);
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: paymentKeys.summary(10) });
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: bookingKeys.all });
  });

  it("useDepositBalanceQuery fetches deposit balance when enabled", async () => {
    const mockBalance: DepositBalanceResponse = {
      bookingId: 10,
      bookingCode: "BK-20261101-0001",
      bookingStatus: "RETURNED",
      totalDepositCollected: 1000000,
      totalPreviousRefunded: 0,
      netAvailableRefund: 1000000,
      customerName: "Nguyen Van A",
    };

    vi.mocked(paymentService.getDepositBalance).mockResolvedValueOnce(mockBalance);

    const { result } = renderHook(() => useDepositBalanceQuery(10), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });

    expect(result.current.data).toEqual(mockBalance);
    expect(paymentService.getDepositBalance).toHaveBeenCalledWith(10);
  });

  it("useRefundDepositMutation calls refundDeposit and invalidates caches", async () => {
    const mockRefundResponse: RefundPaymentResponse = {
      paymentId: 99,
      paymentCode: "PAY-REF-001",
      bookingId: 10,
      bookingCode: "BK-20261101-0001",
      transactionType: "REFUND",
      paymentMethod: "CASH",
      amount: 1000000,
      status: "SUCCESS",
      bookingStatus: "COMPLETED",
      refundedAt: "2026-11-01T11:00:00",
    };

    vi.mocked(paymentService.refundDeposit).mockResolvedValueOnce(mockRefundResponse);
    const invalidateSpy = vi.spyOn(queryClient, "invalidateQueries");

    const { result } = renderHook(() => useRefundDepositMutation(), {
      wrapper: createWrapper(),
    });

    const refundInput: RefundPaymentInput = {
      bookingId: 10,
      refundAmount: 1000000,
      paymentMethod: "CASH",
    };

    await result.current.mutateAsync(refundInput);

    expect(paymentService.refundDeposit).toHaveBeenCalledWith(refundInput);
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: paymentKeys.summary(10) });
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: paymentKeys.depositBalance(10) });
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: bookingKeys.all });
  });
});
