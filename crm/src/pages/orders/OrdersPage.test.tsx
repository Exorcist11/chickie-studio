import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter } from "react-router-dom";
import { AuthProvider } from "../../context/AuthContext";
import { OrdersPage } from "./OrdersPage";
import { bookingService } from "../../services/booking.service";
import { BookingResponse } from "../../types/booking";
import { PageResult } from "../../types/product";
import "../../i18n";

vi.mock("../../services/booking.service", () => ({
  bookingService: {
    getBookings: vi.fn(),
    getBookingById: vi.fn(),
    updateBookingStatus: vi.fn(),
    extendHold: vi.fn(),
    releaseExpiredHolds: vi.fn(),
  },
}));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: false, gcTime: 0 },
    mutations: { retry: false },
  },
});

const renderComponent = () => {
  return render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <OrdersPage />
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
};

describe("OrdersPage", () => {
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
    size: 10,
    number: 0,
    first: true,
    last: true,
    empty: false,
  };

  beforeEach(() => {
    vi.clearAllMocks();
    queryClient.clear();
    vi.mocked(bookingService.getBookings).mockResolvedValue(samplePageResult);
  });

  it("renders page header, stat cards, filter tabs and data table row", async () => {
    renderComponent();

    expect(screen.getByText("Quản Lý Đơn Thuê")).toBeInTheDocument();
    expect(screen.getByText("Tổng đơn thuê")).toBeInTheDocument();
    expect(screen.getByText("Chờ xác nhận")).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText("BK20261025-ABCD")).toBeInTheDocument();
      expect(screen.getByText("Trần Thu Hà")).toBeInTheDocument();
      expect(screen.getByText("0987654321")).toBeInTheDocument();
    });
  });

  it("switches filter tabs and triggers API with corresponding status", async () => {
    renderComponent();

    await waitFor(() => {
      expect(screen.getByText("BK20261025-ABCD")).toBeInTheDocument();
    });

    const pendingTab = screen.getByRole("button", { name: "Chờ duyệt" });
    fireEvent.click(pendingTab);

    await waitFor(() => {
      expect(bookingService.getBookings).toHaveBeenCalledWith(
        expect.objectContaining({ status: "PENDING" })
      );
    });

    const todayDeliverTab = screen.getByRole("button", { name: "Cần giao hôm nay" });
    fireEvent.click(todayDeliverTab);

    await waitFor(() => {
      expect(bookingService.getBookings).toHaveBeenCalledWith(
        expect.objectContaining({ todayDeliver: true })
      );
    });
  });

  it("opens BookingDetailModal when clicking on booking code", async () => {
    renderComponent();

    await waitFor(() => {
      expect(screen.getByText("BK20261025-ABCD")).toBeInTheDocument();
    });

    const codeBtn = screen.getByText("BK20261025-ABCD");
    fireEvent.click(codeBtn);

    expect(screen.getByText("Thông tin khách hàng")).toBeInTheDocument();
    expect(screen.getByText("Chi tiết trang phục / thiết bị thuê")).toBeInTheDocument();
  });

  it("opens UpdateStatusModal on quick action click and triggers status mutation", async () => {
    vi.mocked(bookingService.updateBookingStatus).mockResolvedValueOnce({
      ...sampleBooking,
      status: "CONFIRMED",
    });

    renderComponent();

    await waitFor(() => {
      expect(screen.getByText("BK20261025-ABCD")).toBeInTheDocument();
    });

    const approveBtn = screen.getByRole("button", { name: /Duyệt đơn/i });
    fireEvent.click(approveBtn);

    expect(screen.getByText("Cập nhật trạng thái đơn")).toBeInTheDocument();

    const confirmModalBtn = screen.getByRole("button", { name: "Xác nhận" });
    fireEvent.click(confirmModalBtn);

    await waitFor(() => {
      expect(bookingService.updateBookingStatus).toHaveBeenCalledWith(
        1,
        expect.objectContaining({ status: "CONFIRMED" })
      );
    });
  });

  it("handles search input filtering", async () => {
    renderComponent();

    const searchInput = screen.getByPlaceholderText(
      "Tìm theo mã đơn, số điện thoại, tên khách hàng..."
    );
    fireEvent.change(searchInput, { target: { value: "Thu Hà" } });

    await waitFor(
      () => {
        expect(bookingService.getBookings).toHaveBeenCalledWith(
          expect.objectContaining({ search: "Thu Hà" })
        );
      },
      { timeout: 1000 }
    );
  });

  it("renders hold remaining time badge for PENDING booking with holdExpiresAt", async () => {
    // 30 mins in future
    const futureDate = new Date(Date.now() + 30 * 60 * 1000).toISOString();
    const holdBooking: BookingResponse = {
      ...sampleBooking,
      holdExpiresAt: futureDate,
      extensionCount: 1,
    };

    vi.mocked(bookingService.getBookings).mockResolvedValueOnce({
      ...samplePageResult,
      content: [holdBooking],
    });

    renderComponent();

    await waitFor(() => {
      expect(screen.getByText("BK20261025-ABCD")).toBeInTheDocument();
    });

    expect(screen.getByText(/\(\+1\/3\)/)).toBeInTheDocument();
    expect(screen.getByText(/Hết hạn sau/)).toBeInTheDocument();
  });

  it("opens ExtendHoldModal on quick action and calls extendHold API", async () => {
    vi.mocked(bookingService.extendHold).mockResolvedValueOnce({
      ...sampleBooking,
      holdExpiresAt: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
      extensionCount: 1,
    });

    renderComponent();

    await waitFor(() => {
      expect(screen.getByText("BK20261025-ABCD")).toBeInTheDocument();
    });

    const extendHoldBtn = screen.getByRole("button", { name: "Gia hạn cọc" });
    expect(extendHoldBtn).toBeInTheDocument();
    expect(extendHoldBtn).not.toBeDisabled();
    fireEvent.click(extendHoldBtn);

    // Modal opens
    expect(screen.getByText(/Gia hạn thời gian giữ chỗ cọc/i)).toBeInTheDocument();

    // Fill in reason (>= 5 chars)
    const reasonInput = screen.getByLabelText(/Lý do gia hạn/i);
    fireEvent.change(reasonInput, { target: { value: "Khách đang chuyển khoản ngân hàng" } });

    // Click confirm in modal
    const confirmBtn = screen.getByRole("button", { name: /Xác nhận gia hạn/i });
    fireEvent.click(confirmBtn);

    await waitFor(() => {
      expect(bookingService.extendHold).toHaveBeenCalledWith(1, {
        additionalMinutes: 60, // default preset
        reason: "Khách đang chuyển khoản ngân hàng",
      });
    });
  });

  it("disables extend hold quick action button when extensionCount is 3", async () => {
    const maxHoldBooking: BookingResponse = {
      ...sampleBooking,
      holdExpiresAt: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
      extensionCount: 3,
    };

    vi.mocked(bookingService.getBookings).mockResolvedValueOnce({
      ...samplePageResult,
      content: [maxHoldBooking],
    });

    renderComponent();

    await waitFor(() => {
      expect(screen.getByText("BK20261025-ABCD")).toBeInTheDocument();
    });

    const extendHoldBtn = screen.getByRole("button", { name: "Gia hạn cọc" });
    expect(extendHoldBtn).toBeDisabled();
  });
});
