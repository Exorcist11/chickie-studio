import { apiClient } from "./apiClient";
import { toQueryString } from "../utils/queryString";
import {
  ActionQueueItem,
  ActionQueueType,
  CategoryUtilization,
  DashboardSummary,
  DateRange,
  DeadStock,
  RevenuePoint,
  RevenueSummary,
  TopProduct,
} from "../types/report";

const DASHBOARD_URL = "/api/admin/dashboard";
const REPORT_URL = "/api/admin/reports";

export const reportService = {
  async getDashboardSummary(): Promise<DashboardSummary> {
    const res = await apiClient.get<DashboardSummary>(`${DASHBOARD_URL}/summary`);
    return res.data;
  },

  async getActionQueue(type: ActionQueueType): Promise<ActionQueueItem[]> {
    const res = await apiClient.get<ActionQueueItem[]>(`${DASHBOARD_URL}/action-queue${toQueryString({ type })}`);
    return res.data;
  },

  async getRevenueSummary(range: DateRange): Promise<RevenueSummary> {
    const res = await apiClient.get<RevenueSummary>(`${REPORT_URL}/revenue-summary${toQueryString(range)}`);
    return res.data;
  },

  async getRevenueDetails(range: DateRange, period: "DAILY" | "MONTHLY" = "DAILY"): Promise<RevenuePoint[]> {
    const res = await apiClient.get<RevenuePoint[]>(`${REPORT_URL}/revenue-details${toQueryString({ ...range, period })}`);
    return res.data;
  },

  exportRevenue(range: DateRange): Promise<Blob> {
    return apiClient.download(`${REPORT_URL}/revenue-export${toQueryString(range)}`);
  },

  async getTopProducts(range: DateRange): Promise<TopProduct[]> {
    const res = await apiClient.get<TopProduct[]>(`${REPORT_URL}/top-products${toQueryString(range)}`);
    return res.data;
  },

  async getWarehouseUtilization(range: DateRange): Promise<CategoryUtilization[]> {
    const res = await apiClient.get<CategoryUtilization[]>(`${REPORT_URL}/warehouse-utilization${toQueryString(range)}`);
    return res.data;
  },

  async getDeadStock(inactiveDays: number): Promise<DeadStock[]> {
    const res = await apiClient.get<DeadStock[]>(`${REPORT_URL}/dead-stock${toQueryString({ inactiveDays })}`);
    return res.data;
  },
};
