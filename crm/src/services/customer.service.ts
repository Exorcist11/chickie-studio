import { apiClient } from "./apiClient";
import { toQueryString } from "../utils/queryString";
import { PageResult } from "../types/product";
import {
  CustomerDetail,
  CustomerNote,
  CustomerQueryParams,
  CustomerSummary,
  UpdateCustomerInput,
} from "../types/customer";

const CUSTOMER_URL = "/api/admin/customers";

export const customerService = {
  async getCustomers(params: CustomerQueryParams = {}): Promise<PageResult<CustomerSummary>> {
    const res = await apiClient.get<PageResult<CustomerSummary>>(`${CUSTOMER_URL}${toQueryString(params)}`);
    return res.data;
  },

  async getCustomer(id: number): Promise<CustomerDetail> {
    const res = await apiClient.get<CustomerDetail>(`${CUSTOMER_URL}/${id}`);
    return res.data;
  },

  async updateCustomer(id: number, data: UpdateCustomerInput): Promise<CustomerDetail> {
    const res = await apiClient.put<CustomerDetail>(`${CUSTOMER_URL}/${id}`, data);
    return res.data;
  },

  async addToBlacklist(id: number, reason: string): Promise<void> {
    await apiClient.post<void>(`${CUSTOMER_URL}/${id}/blacklist`, { reason });
  },

  async removeFromBlacklist(id: number, reason: string): Promise<void> {
    await apiClient.delete<void>(`${CUSTOMER_URL}/${id}/blacklist`, { body: JSON.stringify({ reason }) });
  },

  async getNotes(id: number): Promise<CustomerNote[]> {
    const res = await apiClient.get<CustomerNote[]>(`${CUSTOMER_URL}/${id}/notes`);
    return res.data;
  },

  async addNote(id: number, content: string): Promise<CustomerNote> {
    const res = await apiClient.post<CustomerNote>(`${CUSTOMER_URL}/${id}/notes`, { content });
    return res.data;
  },
};
