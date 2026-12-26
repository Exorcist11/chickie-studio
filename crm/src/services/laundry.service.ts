import { apiClient } from "./apiClient";
import { toQueryString } from "../utils/queryString";
import {
  LaundryQueryParams,
  LaundrySummary,
  LaundryTask,
  SendVendorInput,
  UpdateLaundryTaskInput,
} from "../types/laundry";

const LAUNDRY_URL = "/api/admin/laundry-maintenance";

export const laundryService = {
  async getQueue(params: LaundryQueryParams = {}): Promise<LaundryTask[]> {
    const res = await apiClient.get<LaundryTask[]>(`${LAUNDRY_URL}/queue${toQueryString(params)}`);
    return res.data;
  },

  async getSummary(): Promise<LaundrySummary> {
    const res = await apiClient.get<LaundrySummary>(`${LAUNDRY_URL}/summary`);
    return res.data;
  },

  async sendToVendor(data: SendVendorInput): Promise<LaundryTask> {
    const res = await apiClient.post<LaundryTask>(`${LAUNDRY_URL}/send-vendor`, data);
    return res.data;
  },

  async updateTask(id: number, data: UpdateLaundryTaskInput): Promise<LaundryTask> {
    const res = await apiClient.patch<LaundryTask>(`${LAUNDRY_URL}/${id}`, data);
    return res.data;
  },

  async complete(id: number, qualityNote?: string): Promise<void> {
    await apiClient.post<void>(`${LAUNDRY_URL}/${id}/complete`, { qualityNote });
  },

  async transferToRepair(id: number, issueDescription: string): Promise<void> {
    await apiClient.post<void>(`${LAUNDRY_URL}/${id}/transfer-repair`, { issueDescription });
  },

  async retire(id: number, issueDescription: string): Promise<void> {
    await apiClient.post<void>(`${LAUNDRY_URL}/${id}/retire`, { issueDescription });
  },
};
