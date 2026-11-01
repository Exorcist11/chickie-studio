import { describe, it, expect, vi, beforeEach } from "vitest";
import { bookingService } from "./booking.service";
import { apiClient } from "./apiClient";
import { BookingResponse, UpdateBookingStatusInput } from "../types/booking";
import { PageResult } from "../types/product";

vi.mock("./apiClient", () => ({
  apiClient: {
    get: vi.fn(),
    patch: vi.fn(),
    post: vi.fn(),
  },
}));

describe("bookingService", () => {
  const sampleBooking: BookingResponse = {
    id: 1,
    bookingCode: "BK20261025-ABCD",
    customerName: "Trần Thu Hà",
    customerPhone: "0987654321",
    deliveryMethod: "PICKUP_STORE",
    rentalStartDate: "2026-10-27",
    rentalEndDate: "2026-10-28",
    durationDays: 2,
    status: "PENDING",
    totalRentalPrice: 300000,
    totalDepositPrice: 500000,
    totalAmount: 800000,
    createdAt: "2026-10-25T10:00:00",
    items: [],
  };

  const samplePageResult: PageResult<BookingResponse> = {
    content: [sampleBooking],
    totalElements: 1,
    totalPages: 1,
    size: 20,
    number: 0,
    first: true,
    last: true,
    empty: false,
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("getBookings calls /api/admin/bookings with formatted params", async () => {
    vi.mocked(apiClient.get).mockResolvedValueOnce({
      code: 200,
      data: samplePageResult,
      message: "Success",
      timestamp: "2026-10-25T10:00:00Z",
    });

    const result = await bookingService.getBookings({
      status: "PENDING",
      search: "Trần",
      todayDeliver: true,
      todayReturn: false,
      overdue: false,
      page: 0,
      size: 10,
      sort: "createdAt,desc",
    });

    expect(apiClient.get).toHaveBeenCalledWith(
      expect.stringContaining("/api/admin/bookings?")
    );
    expect(apiClient.get).toHaveBeenCalledWith(
      expect.stringContaining("status=PENDING")
    );
    expect(apiClient.get).toHaveBeenCalledWith(
      expect.stringContaining("search=Tr%E1%BA%A7n")
    );
    expect(apiClient.get).toHaveBeenCalledWith(
      expect.stringContaining("todayDeliver=true")
    );
    expect(result.content).toHaveLength(1);
    expect(result.content[0].bookingCode).toBe("BK20261025-ABCD");
  });

  it("getBookings without params calls endpoint directly", async () => {
    vi.mocked(apiClient.get).mockResolvedValueOnce({
      code: 200,
      data: samplePageResult,
      message: "Success",
      timestamp: "2026-10-25T10:00:00Z",
    });

    const result = await bookingService.getBookings();
    expect(apiClient.get).toHaveBeenCalledWith("/api/admin/bookings");
    expect(result.totalElements).toBe(1);
  });

  it("getBookingById calls /api/admin/bookings/{id}", async () => {
    vi.mocked(apiClient.get).mockResolvedValueOnce({
      code: 200,
      data: sampleBooking,
      message: "Success",
      timestamp: "2026-10-25T10:00:00Z",
    });

    const result = await bookingService.getBookingById(1);
    expect(apiClient.get).toHaveBeenCalledWith("/api/admin/bookings/1");
    expect(result.id).toBe(1);
    expect(result.customerName).toBe("Trần Thu Hà");
  });

  it("updateBookingStatus calls PATCH /api/admin/bookings/{id}/status", async () => {
    const updatedBooking = { ...sampleBooking, status: "CONFIRMED" as const };
    vi.mocked(apiClient.patch).mockResolvedValueOnce({
      code: 200,
      data: updatedBooking,
      message: "Success",
      timestamp: "2026-10-25T10:00:00Z",
    });

    const input: UpdateBookingStatusInput = {
      status: "CONFIRMED",
      note: "Đã liên hệ khách",
    };

    const result = await bookingService.updateBookingStatus(1, input);
    expect(apiClient.patch).toHaveBeenCalledWith(
      "/api/admin/bookings/1/status",
      input
    );
    expect(result.status).toBe("CONFIRMED");
  });

  it("extendHold calls POST /api/admin/bookings/{id}/extend-hold", async () => {
    const extendedBooking = {
      ...sampleBooking,
      holdExpiresAt: "2026-10-25T12:00:00",
      extensionCount: 1,
    };
    vi.mocked(apiClient.post).mockResolvedValueOnce({
      code: 200,
      data: extendedBooking,
      message: "Success",
      timestamp: "2026-10-25T10:00:00Z",
    });

    const result = await bookingService.extendHold(1, {
      additionalMinutes: 60,
      reason: "Khách hẹn chuyển cọc sau giờ làm",
    });

    expect(apiClient.post).toHaveBeenCalledWith(
      "/api/admin/bookings/1/extend-hold",
      {
        additionalMinutes: 60,
        reason: "Khách hẹn chuyển cọc sau giờ làm",
      }
    );
    expect(result.extensionCount).toBe(1);
    expect(result.holdExpiresAt).toBe("2026-10-25T12:00:00");
  });

  it("releaseExpiredHolds calls POST /api/admin/bookings/release-expired-holds", async () => {
    vi.mocked(apiClient.post).mockResolvedValueOnce({
      code: 200,
      data: { count: 3 },
      message: "Success",
      timestamp: "2026-10-25T10:00:00Z",
    });

    const result = await bookingService.releaseExpiredHolds();

    expect(apiClient.post).toHaveBeenCalledWith(
      "/api/admin/bookings/release-expired-holds"
    );
    expect(result.count).toBe(3);
  });
});
