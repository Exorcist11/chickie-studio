import { apiClient } from "./apiClient";
import { toQueryString } from "../utils/queryString";
import { FittingAppointment, FittingStatus } from "../types/fitting";

const FITTING_URL = "/api/admin/fitting-appointments";

export const fittingService = {
  async getAppointments(from: string, to: string): Promise<FittingAppointment[]> {
    const res = await apiClient.get<FittingAppointment[]>(`${FITTING_URL}${toQueryString({ from, to })}`);
    return res.data;
  },

  async updateStatus(id: number, status: FittingStatus): Promise<FittingAppointment> {
    const res = await apiClient.patch<FittingAppointment>(`${FITTING_URL}/${id}/status`, { status });
    return res.data;
  },
};
