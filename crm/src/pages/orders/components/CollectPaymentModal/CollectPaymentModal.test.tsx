import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { CollectPaymentModal } from "./CollectPaymentModal";
import "../../../../i18n";

describe("CollectPaymentModal", () => {
  const defaultProps = {
    open: true,
    bookingId: 10,
    bookingCode: "BK-20261101-0001",
    initialType: "DEPOSIT" as const,
    remainingDeposit: 500000,
    remainingRental: 300000,
    loading: false,
    onClose: vi.fn(),
    onConfirm: vi.fn().mockResolvedValue(undefined),
  };

  it("renders correctly with default DEPOSIT selected", () => {
    render(<CollectPaymentModal {...defaultProps} />);

    expect(screen.getByText(/Ghi nhận thanh toán - BK-20261101-0001/i)).toBeInTheDocument();
    expect(screen.getByText("Tiền mặt tại quầy")).toBeInTheDocument();
    expect(screen.getByText("Chuyển khoản (VietQR)")).toBeInTheDocument();
    expect(screen.getByText("Xác nhận")).toBeInTheDocument();
  });

  it("switches to RENTAL_FEE when clicked", () => {
    render(<CollectPaymentModal {...defaultProps} />);

    const rentalBtn = screen.getByText("Tiền thuê").closest("button");
    expect(rentalBtn).toBeInTheDocument();
    fireEvent.click(rentalBtn!);

    // Sau khi switch sang Tiền thuê, maxAllowed đổi sang 300,000 VND
    expect(screen.getByDisplayValue("300.000")).toBeInTheDocument();
  });

  it("switches payment method to BANK_TRANSFER and shows bank transaction input", () => {
    render(<CollectPaymentModal {...defaultProps} />);

    expect(screen.queryByPlaceholderText(/FT2630018902/i)).not.toBeInTheDocument();

    const bankRadio = screen.getByLabelText(/Chuyển khoản \(VietQR\)/i);
    fireEvent.click(bankRadio);

    expect(screen.getByPlaceholderText(/FT2630018902/i)).toBeInTheDocument();
  });

  it("submits valid cash payment successfully", async () => {
    const onConfirm = vi.fn().mockResolvedValue(undefined);
    render(<CollectPaymentModal {...defaultProps} onConfirm={onConfirm} />);

    const noteInput = screen.getByPlaceholderText(/Nhập ghi chú thêm nếu có/i);
    fireEvent.change(noteInput, { target: { value: "Khách trả tiền mặt tại quầy" } });

    const submitBtn = screen.getByRole("button", { name: "Xác nhận" });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(onConfirm).toHaveBeenCalledWith({
        bookingId: 10,
        transactionType: "DEPOSIT",
        paymentMethod: "CASH",
        amount: 500000,
        bankTransactionId: undefined,
        note: "Khách trả tiền mặt tại quầy",
      });
    });
  });

  it("submits bank transfer with bank transaction id", async () => {
    const onConfirm = vi.fn().mockResolvedValue(undefined);
    render(<CollectPaymentModal {...defaultProps} onConfirm={onConfirm} />);

    const bankRadio = screen.getByLabelText(/Chuyển khoản \(VietQR\)/i);
    fireEvent.click(bankRadio);

    const bankTxInput = screen.getByPlaceholderText(/FT2630018902/i);
    fireEvent.change(bankTxInput, { target: { value: "FT998877" } });

    const submitBtn = screen.getByRole("button", { name: "Xác nhận" });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(onConfirm).toHaveBeenCalledWith({
        bookingId: 10,
        transactionType: "DEPOSIT",
        paymentMethod: "BANK_TRANSFER",
        amount: 500000,
        bankTransactionId: "FT998877",
        note: undefined,
      });
    });
  });

  it("calls onClose when cancel button is clicked", () => {
    const onClose = vi.fn();
    render(<CollectPaymentModal {...defaultProps} onClose={onClose} />);

    const cancelBtn = screen.getByRole("button", { name: "Hủy" });
    fireEvent.click(cancelBtn);

    expect(onClose).toHaveBeenCalled();
  });

  it("disables buttons when loading is true", () => {
    render(<CollectPaymentModal {...defaultProps} loading={true} />);

    const cancelBtn = screen.getByRole("button", { name: "Hủy" });
    expect(cancelBtn).toBeDisabled();

    expect(screen.getByText("Đang xử lý...")).toBeInTheDocument();
  });
});
