import {
  BookingResponse,
  BookingTrackingRequest,
  CreateBookingRequest,
  Handover,
} from "@/types/booking";
import { apiPost, apiRequest } from "./http";

const BASE_PATH = "/api/public/bookings";

/** Gửi yêu cầu đặt thuê (BOK-001). Lỗi phải được báo cho khách, không bao giờ trả về đơn giả. */
export function createBooking(
  request: CreateBookingRequest
): Promise<BookingResponse> {
  return apiPost(BASE_PATH, request);
}

/** Đọc đơn vừa đặt theo mã đơn (BOK-001). */
export function getBookingByCode(bookingCode: string): Promise<BookingResponse> {
  return apiRequest(`${BASE_PATH}/${encodeURIComponent(bookingCode)}`, {
    cache: "no-store",
  });
}

const trimTracking = ({ bookingCode, phone }: BookingTrackingRequest) => ({
  bookingCode: bookingCode.trim(),
  phone: phone.trim(),
});

/** Tra cứu đơn bằng mã đơn và số điện thoại (BOK-005). */
export function trackBooking(
  request: BookingTrackingRequest
): Promise<BookingResponse> {
  return apiPost(`${BASE_PATH}/tracking`, trimTracking(request));
}

/** Biên bản giao và nhận đồ của đơn (BOK-009). */
export function getHandovers(
  request: BookingTrackingRequest
): Promise<Handover[]> {
  return apiPost(`${BASE_PATH}/handover-doc`, trimTracking(request));
}

export function confirmHandover(
  request: BookingTrackingRequest
): Promise<Handover> {
  return apiPost(`${BASE_PATH}/handover-confirm`, trimTracking(request));
}
