import { BookingResponse } from "@/types/booking";
import { Combo, CreateComboBookingRequest } from "@/types/combo";
import { apiPost, readPublicData } from "./http";

export async function getCombos(): Promise<Combo[]> {
  return (await readPublicData<Combo[]>("/api/public/combos")) ?? [];
}

export function getCombo(slug: string): Promise<Combo | null> {
  return readPublicData<Combo>(`/api/public/combos/${encodeURIComponent(slug)}`);
}

export function createComboBooking(
  request: CreateComboBookingRequest
): Promise<BookingResponse> {
  return apiPost("/api/public/bookings/combo", request);
}
