export const damageKeys = {
  all: ["damages"] as const,
  bookings: () => [...damageKeys.all, "booking"] as const,
  booking: (bookingId: number) => [...damageKeys.bookings(), bookingId] as const,
  summaries: () => [...damageKeys.all, "summary"] as const,
  summary: (bookingId: number) => [...damageKeys.summaries(), bookingId] as const,
  lateFees: () => [...damageKeys.all, "late-fee"] as const,
  lateFee: (bookingId: number) => [...damageKeys.lateFees(), bookingId] as const,
};
