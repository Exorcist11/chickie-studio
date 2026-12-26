import {
  CreateFittingRequest,
  FittingAppointment,
  FittingSlot,
} from "@/types/fitting";
import { apiPost, apiRequest } from "./http";

const BASE_PATH = "/api/public/fitting-appointments";

export function getFittingSlots(date: string): Promise<FittingSlot[]> {
  return apiRequest(`${BASE_PATH}/available-slots?date=${date}`, {
    cache: "no-store",
  });
}

export function createFitting(
  request: CreateFittingRequest
): Promise<FittingAppointment> {
  return apiPost(BASE_PATH, request);
}

export function cancelFitting(
  appointmentCode: string,
  phone: string
): Promise<FittingAppointment> {
  return apiPost(`${BASE_PATH}/cancel`, { appointmentCode, phone });
}
