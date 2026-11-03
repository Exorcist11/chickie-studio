import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { paymentService } from "../../services/payment.service";
import { paymentKeys } from "./paymentKeys";
import { bookingKeys } from "./bookingKeys";
import {
  CollectPaymentInput,
  RefundPaymentInput,
  VoidPaymentInput,
} from "../../types/payment";

export const useBookingPaymentSummaryQuery = (bookingId: number, enabled: boolean = true) => {
  return useQuery({
    queryKey: paymentKeys.summary(bookingId),
    queryFn: () => paymentService.getBookingPaymentSummary(bookingId),
    enabled: Boolean(bookingId && bookingId > 0 && enabled),
    staleTime: 10000,
  });
};

export const useDepositBalanceQuery = (bookingId: number, enabled: boolean = true) => {
  return useQuery({
    queryKey: paymentKeys.depositBalance(bookingId),
    queryFn: () => paymentService.getDepositBalance(bookingId),
    enabled: Boolean(bookingId && bookingId > 0 && enabled),
    staleTime: 5000,
  });
};

export const useCollectPaymentMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CollectPaymentInput) => paymentService.collectPayment(data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: paymentKeys.summary(variables.bookingId) });
      queryClient.invalidateQueries({ queryKey: bookingKeys.all });
    },
  });
};

export const useRefundDepositMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: RefundPaymentInput) => paymentService.refundDeposit(data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: paymentKeys.summary(variables.bookingId) });
      queryClient.invalidateQueries({ queryKey: paymentKeys.depositBalance(variables.bookingId) });
      queryClient.invalidateQueries({ queryKey: bookingKeys.all });
    },
  });
};

export const useVoidPaymentMutation = (bookingId: number) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ paymentId, data }: { paymentId: number; data: VoidPaymentInput }) =>
      paymentService.voidPayment(paymentId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: paymentKeys.summary(bookingId) });
      queryClient.invalidateQueries({ queryKey: paymentKeys.depositBalance(bookingId) });
      queryClient.invalidateQueries({ queryKey: bookingKeys.all });
    },
  });
};
