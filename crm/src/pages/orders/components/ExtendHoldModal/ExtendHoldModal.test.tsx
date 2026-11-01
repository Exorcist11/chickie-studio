import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { axe } from "vitest-axe";
import { ExtendHoldModal } from "./ExtendHoldModal";
import { BookingResponse } from "../../../../types/booking";
import "../../../../i18n";

describe("ExtendHoldModal Component", () => {
  const mockBooking: BookingResponse = {
    id: 10,
    bookingCode: "BK20261105-001",
    customerName: "Nguyễn Hải Yến",
    customerPhone: "0987654321",
    deliveryMethod: "PICKUP_STORE",
    rentalStartDate: "2026-11-10",
    rentalEndDate: "2026-11-12",
    durationDays: 2,
    status: "PENDING",
    totalRentalPrice: 400000,
    totalDepositPrice: 800000,
    totalAmount: 1200000,
    holdExpiresAt: "2026-11-05T16:00:00",
    extensionCount: 1,
    createdAt: "2026-11-05T14:00:00",
    items: [],
  };

  const handleConfirm = vi.fn();
  const handleClose = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("does not render when open is false or booking is null", () => {
    const { rerender } = render(
      <ExtendHoldModal
        open={false}
        booking={mockBooking}
        onClose={handleClose}
        onConfirm={handleConfirm}
      />
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    rerender(
      <ExtendHoldModal
        open={true}
        booking={null}
        onClose={handleClose}
        onConfirm={handleConfirm}
      />
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("renders booking details, current deadline and extension count correctly", () => {
    render(
      <ExtendHoldModal
        open={true}
        booking={mockBooking}
        onClose={handleClose}
        onConfirm={handleConfirm}
      />
    );

    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByText("BK20261105-001")).toBeInTheDocument();
    expect(screen.getByText(/Nguyễn Hải Yến/i)).toBeInTheDocument();
    expect(screen.getByText("1 / 3")).toBeInTheDocument();
  });

  it("changes additional minutes when clicking preset buttons", async () => {
    const user = userEvent.setup();
    render(
      <ExtendHoldModal
        open={true}
        booking={mockBooking}
        onClose={handleClose}
        onConfirm={handleConfirm}
      />
    );

    const input = screen.getByLabelText(/Thời gian gia hạn thêm/i) as HTMLInputElement;
    expect(input.value).toBe("60");

    const btn30 = screen.getByRole("button", { name: "+30 phút" });
    await user.click(btn30);
    expect(input.value).toBe("30");

    const btn120 = screen.getByRole("button", { name: "+120 phút (2 giờ)" });
    await user.click(btn120);
    expect(input.value).toBe("120");
  });

  it("validates that reason is required with at least 5 characters", async () => {
    const user = userEvent.setup();
    render(
      <ExtendHoldModal
        open={true}
        booking={mockBooking}
        onClose={handleClose}
        onConfirm={handleConfirm}
      />
    );

    const submitBtn = screen.getByRole("button", { name: "Xác nhận gia hạn" });
    await user.click(submitBtn);

    expect(
      screen.getByText("Vui lòng nhập lý do gia hạn (tối thiểu 5 ký tự)")
    ).toBeInTheDocument();
    expect(handleConfirm).not.toHaveBeenCalled();

    // Type less than 5 chars
    const reasonInput = screen.getByPlaceholderText(/Ví dụ: Khách gọi điện/i);
    await user.type(reasonInput, "abc");
    await user.click(submitBtn);
    expect(handleConfirm).not.toHaveBeenCalled();
  });

  it("validates duration range between 1 and 120 minutes", async () => {
    const user = userEvent.setup();
    render(
      <ExtendHoldModal
        open={true}
        booking={mockBooking}
        onClose={handleClose}
        onConfirm={handleConfirm}
      />
    );

    const input = screen.getByLabelText(/Thời gian gia hạn thêm/i);
    await user.clear(input);
    await user.type(input, "150");

    expect(
      screen.getByText("Thời gian gia hạn phải từ 1 đến 120 phút")
    ).toBeInTheDocument();

    const reasonInput = screen.getByPlaceholderText(/Ví dụ: Khách gọi điện/i);
    await user.type(reasonInput, "Khách xin thêm thời gian cọc");

    const submitBtn = screen.getByRole("button", { name: "Xác nhận gia hạn" });
    await user.click(submitBtn);
    expect(handleConfirm).not.toHaveBeenCalled();
  });

  it("successfully submits with valid data", async () => {
    const user = userEvent.setup();
    render(
      <ExtendHoldModal
        open={true}
        booking={mockBooking}
        onClose={handleClose}
        onConfirm={handleConfirm}
      />
    );

    const reasonInput = screen.getByPlaceholderText(/Ví dụ: Khách gọi điện/i);
    await user.type(
      reasonInput,
      "Khách hàng hẹn chiều đi làm về sẽ chuyển khoản cọc"
    );

    const submitBtn = screen.getByRole("button", { name: "Xác nhận gia hạn" });
    await user.click(submitBtn);

    expect(handleConfirm).toHaveBeenCalledWith({
      additionalMinutes: 60,
      reason: "Khách hàng hẹn chiều đi làm về sẽ chuyển khoản cọc",
    });
  });

  it("disables form and submit button when max extensions (3) is reached", () => {
    const maxBooking: BookingResponse = {
      ...mockBooking,
      extensionCount: 3,
    };

    render(
      <ExtendHoldModal
        open={true}
        booking={maxBooking}
        onClose={handleClose}
        onConfirm={handleConfirm}
      />
    );

    expect(
      screen.getByText(
        "Đơn hàng đã đạt giới hạn gia hạn tối đa (3 lần). Không thể gia hạn thêm."
      )
    ).toBeInTheDocument();

    const submitBtn = screen.getByRole("button", { name: "Xác nhận gia hạn" });
    expect(submitBtn).toBeDisabled();
  });

  it("has no accessibility violations", async () => {
    const { container } = render(
      <ExtendHoldModal
        open={true}
        booking={mockBooking}
        onClose={handleClose}
        onConfirm={handleConfirm}
      />
    );

    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});
