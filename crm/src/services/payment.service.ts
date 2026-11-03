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

export const paymentService = {
  async collectPayment(data: CollectPaymentInput): Promise<PaymentResponse> {
    const res = await apiClient.post<PaymentResponse>("/api/admin/payments/collect", data);
    return res.data;
  },

  async getBookingPaymentSummary(bookingId: number): Promise<BookingPaymentSummaryResponse> {
    const res = await apiClient.get<BookingPaymentSummaryResponse>(`/api/admin/payments/booking/${bookingId}`);
    return res.data;
  },

  async getDepositBalance(bookingId: number): Promise<DepositBalanceResponse> {
    const res = await apiClient.get<DepositBalanceResponse>(`/api/admin/payments/deposit-balance/${bookingId}`);
    return res.data;
  },

  async refundDeposit(data: RefundPaymentInput): Promise<RefundPaymentResponse> {
    const res = await apiClient.post<RefundPaymentResponse>("/api/admin/payments/refund", data);
    return res.data;
  },

  async voidPayment(paymentId: number, data: VoidPaymentInput): Promise<PaymentResponse> {
    const res = await apiClient.post<PaymentResponse>(`/api/admin/payments/${paymentId}/void`, data);
    return res.data;
  },
};
