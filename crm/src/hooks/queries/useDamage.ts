import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { damageService } from "../../services/damage.service";
import { damageKeys } from "./damageKeys";
import { paymentKeys } from "./paymentKeys";
import { bookingKeys } from "./bookingKeys";
import { AssessDamageRequest, VoidDamageRequest } from "../../types/damage";

export const useBookingDamagesQuery = (bookingId: number, enabled: boolean = true) => {
  return useQuery({
    queryKey: damageKeys.booking(bookingId),
    queryFn: () => damageService.getBookingDamages(bookingId),
    enabled: Boolean(bookingId && bookingId > 0 && enabled),
    staleTime: 5000,
  });
};

export const useDamageSummaryQuery = (bookingId: number, enabled: boolean = true) => {
  return useQuery({
    queryKey: damageKeys.summary(bookingId),
    queryFn: () => damageService.getDamageSummary(bookingId),
    enabled: Boolean(bookingId && bookingId > 0 && enabled),
    staleTime: 5000,
  });
};

export const useCalculateLateFeeQuery = (bookingId: number, enabled: boolean = true) => {
  return useQuery({
    queryKey: damageKeys.lateFee(bookingId),
    queryFn: () => damageService.calculateLateFee(bookingId),
    enabled: Boolean(bookingId && bookingId > 0 && enabled),
    staleTime: 10000,
  });
};

export const useAssessDamageMutation = (bookingId?: number) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: AssessDamageRequest) => damageService.assessDamage(data),
    onSuccess: (_, variables) => {
      const bId = variables.bookingId || bookingId;
      if (bId) {
        queryClient.invalidateQueries({ queryKey: damageKeys.booking(bId) });
        queryClient.invalidateQueries({ queryKey: damageKeys.summary(bId) });
        queryClient.invalidateQueries({ queryKey: damageKeys.lateFee(bId) });
        queryClient.invalidateQueries({ queryKey: paymentKeys.depositBalance(bId) });
        queryClient.invalidateQueries({ queryKey: paymentKeys.summary(bId) });
      }
      queryClient.invalidateQueries({ queryKey: bookingKeys.all });
    },
  });
};

export const useVoidDamageMutation = (bookingId?: number) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ damageId, data }: { damageId: number; data: VoidDamageRequest }) =>
      damageService.voidDamage(damageId, data),
    onSuccess: () => {
      if (bookingId) {
        queryClient.invalidateQueries({ queryKey: damageKeys.booking(bookingId) });
        queryClient.invalidateQueries({ queryKey: damageKeys.summary(bookingId) });
        queryClient.invalidateQueries({ queryKey: damageKeys.lateFee(bookingId) });
        queryClient.invalidateQueries({ queryKey: paymentKeys.depositBalance(bookingId) });
        queryClient.invalidateQueries({ queryKey: paymentKeys.summary(bookingId) });
      }
      queryClient.invalidateQueries({ queryKey: damageKeys.all });
      queryClient.invalidateQueries({ queryKey: bookingKeys.all });
    },
  });
};
