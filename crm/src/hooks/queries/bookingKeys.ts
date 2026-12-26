import { BookingQueryParams } from "../../types/booking";

export const bookingKeys = {
  all: ["bookings"] as const,
  lists: () => [...bookingKeys.all, "list"] as const,
  list: (params?: BookingQueryParams) => [...bookingKeys.lists(), params] as const,
  details: () => [...bookingKeys.all, "detail"] as const,
  detail: (id: number) => [...bookingKeys.details(), id] as const,
  handovers: (id: number) => [...bookingKeys.detail(id), "handovers"] as const,
  notifications: (id: number) => [...bookingKeys.detail(id), "notifications"] as const,
  vietQr: (id: number) => [...bookingKeys.detail(id), "vietqr"] as const,
};
