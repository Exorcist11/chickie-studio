export const paymentKeys = {
  all: ["payments"] as const,
  summaries: () => [...paymentKeys.all, "summary"] as const,
  summary: (bookingId: number) => [...paymentKeys.summaries(), bookingId] as const,
  depositBalances: () => [...paymentKeys.all, "deposit-balance"] as const,
  depositBalance: (bookingId: number) => [...paymentKeys.depositBalances(), bookingId] as const,
};
