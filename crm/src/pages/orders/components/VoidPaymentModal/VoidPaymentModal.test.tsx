import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { VoidPaymentModal } from "./VoidPaymentModal";
import { PaymentResponse } from "../../../../types/payment";
import "../../../../i18n";

describe("VoidPaymentModal", () => {
  const samplePayment: PaymentResponse = {
    id: 101,
    paymentCode: "PAY-20261101-ABCD",
    bookingId: 1,
    bookingCode: "BK-20261101-0001",
    transactionType: "DEPOSIT",
    paymentMethod: "CASH",
    amount: 500000,
    status: "SUCCESS",
    createdBy: "admin",
    createdAt: "2026-11-01T10:00:00",
  };

  const defaultProps = {
    open: true,
    payment: samplePayment,
    loading: false,
    onClose: vi.fn(),
    onConfirm: vi.fn().mockResolvedValue(undefined),
  };

  it("returns null when payment is null", () => {
    const { container } = render(
      <VoidPaymentModal {...defaultProps} payment={null} />
    );
    expect(container.firstChild).toBeNull();
  });

  it("renders payment details and warning", () => {
    render(<VoidPaymentModal {...defaultProps} />);

    expect(screen.getByRole("heading", { name: /Hủy Phiếu Thu/i })).toBeInTheDocument();
    expect(screen.getByText("PAY-20261101-ABCD")).toBeInTheDocument();
    expect(screen.getByText(/500.000/)).toBeInTheDocument();
    expect(screen.getByText(/Thao tác hủy phiếu thu không thể hoàn tác/i)).toBeInTheDocument();
  });

  it("disables confirm button when reason is empty or less than 5 characters", () => {
    render(<VoidPaymentModal {...defaultProps} />);

    const confirmBtn = screen.getByRole("button", { name: "Hủy phiếu" });
    expect(confirmBtn).toBeDisabled();

    const textarea = screen.getByPlaceholderText(/tối thiểu 5 ký tự/i);
    fireEvent.change(textarea, { target: { value: "abc" } });

    expect(confirmBtn).toBeDisabled();
  });

  it("enables confirm button and calls onConfirm when reason has at least 5 characters", async () => {
    const onConfirm = vi.fn().mockResolvedValue(undefined);
    render(<VoidPaymentModal {...defaultProps} onConfirm={onConfirm} />);

    const textarea = screen.getByPlaceholderText(/tối thiểu 5 ký tự/i);
    fireEvent.change(textarea, { target: { value: "Khách nhập nhầm giao dịch" } });

    const confirmBtn = screen.getByRole("button", { name: "Hủy phiếu" });
    expect(confirmBtn).not.toBeDisabled();

    fireEvent.click(confirmBtn);

    await waitFor(() => {
      expect(onConfirm).toHaveBeenCalledWith(101, "Khách nhập nhầm giao dịch");
    });
  });

  it("calls onClose when cancel button is clicked", () => {
    const onClose = vi.fn();
    render(<VoidPaymentModal {...defaultProps} onClose={onClose} />);

    const cancelBtn = screen.getByRole("button", { name: "Hủy" });
    fireEvent.click(cancelBtn);

    expect(onClose).toHaveBeenCalled();
  });

  it("disables buttons when loading is true", () => {
    render(<VoidPaymentModal {...defaultProps} loading={true} />);

    const cancelBtn = screen.getByRole("button", { name: "Hủy" });
    expect(cancelBtn).toBeDisabled();

    expect(screen.getByText("Đang xử lý...")).toBeInTheDocument();
  });
});
