import { apiClient } from "./apiClient";
import {
  DamageResponse,
  AssessDamageRequest,
  VoidDamageRequest,
  LateFeeCalculationResponse,
  DamageSummaryResponse,
} from "../types/damage";

export const damageService = {
  async assessDamage(data: AssessDamageRequest): Promise<DamageResponse> {
    const res = await apiClient.post<DamageResponse>("/api/admin/damages/assess", data);
    return res.data;
  },

  async getBookingDamages(bookingId: number): Promise<DamageResponse[]> {
    const res = await apiClient.get<DamageResponse[]>(`/api/admin/damages/booking/${bookingId}`);
    return res.data;
  },

  async calculateLateFee(bookingId: number): Promise<LateFeeCalculationResponse> {
    const res = await apiClient.get<LateFeeCalculationResponse>(
      `/api/admin/damages/calculate-late-fee/${bookingId}`
    );
    return res.data;
  },

  async voidDamage(damageId: number, data: VoidDamageRequest): Promise<DamageResponse> {
    const res = await apiClient.post<DamageResponse>(`/api/admin/damages/${damageId}/void`, data);
    return res.data;
  },

  async getDamageSummary(bookingId: number): Promise<DamageSummaryResponse> {
    const res = await apiClient.get<DamageSummaryResponse>(`/api/admin/damages/summary/${bookingId}`);
    return res.data;
  },
};
