import { apiClient } from "./apiClient";
import { PageResult } from "../types/product";
import {
  BookingQueryParams,
  BookingResponse,
  UpdateBookingStatusInput,
  ExtendHoldInput,
  BulkCheckInput,
  BulkCreateInput,
  BulkPreview,
  EmailTemplateType,
  Handover,
  HandoverInput,
  HandoverType,
  NotificationLog,
  VietQr,
} from "../types/booking";

const BOOKING_URL = "/api/admin/bookings";

export const bookingService = {
  async getBookings(params?: BookingQueryParams): Promise<PageResult<BookingResponse>> {
    const query = new URLSearchParams();
    if (params) {
      if (params.status) query.set("status", params.status);
      if (params.search) query.set("search", params.search);
      if (params.startDate) query.set("startDate", params.startDate);
      if (params.endDate) query.set("endDate", params.endDate);
      if (params.todayDeliver !== undefined) query.set("todayDeliver", String(params.todayDeliver));
      if (params.todayReturn !== undefined) query.set("todayReturn", String(params.todayReturn));
      if (params.overdue !== undefined) query.set("overdue", String(params.overdue));
      if (params.page !== undefined) query.set("page", String(params.page));
      if (params.size !== undefined) query.set("size", String(params.size));
      if (params.sort) query.set("sort", params.sort);
    }
    const queryString = query.toString();
    const endpoint = `/api/admin/bookings${queryString ? `?${queryString}` : ""}`;
    const res = await apiClient.get<PageResult<BookingResponse>>(endpoint);
    return res.data;
  },

  async getBookingById(id: number): Promise<BookingResponse> {
    const res = await apiClient.get<BookingResponse>(`/api/admin/bookings/${id}`);
    return res.data;
  },

  async updateBookingStatus(
    id: number,
    data: UpdateBookingStatusInput
  ): Promise<BookingResponse> {
    const res = await apiClient.patch<BookingResponse>(`/api/admin/bookings/${id}/status`, data);
    return res.data;
  },

  async extendHold(
    id: number,
    data: ExtendHoldInput
  ): Promise<BookingResponse> {
    const res = await apiClient.post<BookingResponse>(`/api/admin/bookings/${id}/extend-hold`, data);
    return res.data;
  },

  async releaseExpiredHolds(): Promise<{ count: number }> {
    const res = await apiClient.post<{ count: number }>(`/api/admin/bookings/release-expired-holds`);
    return res.data;
  },

  async revokeStudentDiscount(id: number): Promise<BookingResponse> {
    const res = await apiClient.post<BookingResponse>(`${BOOKING_URL}/${id}/revoke-student-discount`);
    return res.data;
  },

  async changeMemberVariant(id: number, itemId: number, variantId: number, reason: string): Promise<BookingResponse> {
    const res = await apiClient.patch<BookingResponse>(`${BOOKING_URL}/${id}/items/${itemId}/variant`, { variantId, reason });
    return res.data;
  },

  downloadBulkTemplate(): Promise<Blob> {
    return apiClient.download(`${BOOKING_URL}/bulk-template`);
  },

  downloadPackingList(id: number): Promise<Blob> {
    return apiClient.download(`${BOOKING_URL}/${id}/packing-list`);
  },

  async parseBulkExcel(file: File, rentalStartDate: string, rentalEndDate: string): Promise<BulkPreview> {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("rentalStartDate", rentalStartDate);
    formData.append("rentalEndDate", rentalEndDate);
    const res = await apiClient.post<BulkPreview>(`${BOOKING_URL}/bulk-parse`, formData);
    return res.data;
  },

  async checkBulkBooking(data: BulkCheckInput): Promise<BulkPreview> {
    const res = await apiClient.post<BulkPreview>(`${BOOKING_URL}/bulk-check`, data);
    return res.data;
  },

  async createBulkBooking(data: BulkCreateInput): Promise<BookingResponse> {
    const res = await apiClient.post<BookingResponse>(`${BOOKING_URL}/bulk-create`, data);
    return res.data;
  },

  async getHandovers(id: number): Promise<Handover[]> {
    const res = await apiClient.get<Handover[]>(`${BOOKING_URL}/${id}/handovers`);
    return res.data;
  },

  async createHandover(id: number, type: HandoverType, data: HandoverInput): Promise<Handover> {
    const path = type === "DELIVERY" ? "handover" : "return-handover";
    const res = await apiClient.post<Handover>(`${BOOKING_URL}/${id}/${path}`, data);
    return res.data;
  },

  async getVietQr(id: number): Promise<VietQr> {
    const res = await apiClient.get<VietQr>(`${BOOKING_URL}/${id}/vietqr`);
    return res.data;
  },

  async getNotifications(id: number): Promise<NotificationLog[]> {
    const res = await apiClient.get<NotificationLog[]>(`${BOOKING_URL}/${id}/notifications`);
    return res.data;
  },

  async resendEmail(id: number, templateType: EmailTemplateType): Promise<NotificationLog> {
    const res = await apiClient.post<NotificationLog>(`${BOOKING_URL}/${id}/resend-email`, { templateType });
    return res.data;
  },
};
