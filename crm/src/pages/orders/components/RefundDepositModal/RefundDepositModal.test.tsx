import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { RefundDepositModal } from "./RefundDepositModal";
import { DepositBalanceResponse } from "../../../../types/payment";
import "../../../../i18n";

describe("RefundDepositModal", () => {
  const mockDepositBalance: DepositBalanceResponse = {
    bookingId: 10,
    bookingCode: "BK-20261101-0001",
    bookingStatus: "RETURNED",
    totalDepositCollected: 1000000,
    totalPreviousRefunded: 0,
    netAvailableRefund: 1000000,
    customerName: "Nguyễn Mai Anh",
    customerPhone: "0987654321",
    customerEmail: "maianh@example.com",
  };

  const defaultProps = {
    open: true,
    bookingId: 10,
    bookingCode: "BK-20261101-0001",
    depositBalance: mockDepositBalance,
    loading: false,
    onClose: vi.fn(),
    onConfirm: vi.fn().mockResolvedValue(undefined),
  };

  it("renders correctly with customer info and deposit balance", () => {
    render(<RefundDepositModal {...defaultProps} />);

    expect(screen.getByText(/Hoàn Trả Tiền Cọc - BK-20261101-0001/i)).toBeInTheDocument();
    expect(screen.getByText(/Nguyễn Mai Anh/i)).toBeInTheDocument();
    expect(screen.getByText("Tiền mặt tại quầy")).toBeInTheDocument();
    expect(screen.getByText("Chuyển khoản (VietQR)")).toBeInTheDocument();
    expect(screen.getByText("Xác nhận hoàn cọc & Đóng đơn")).toBeInTheDocument();
  });

  it("auto calculates net refund amount when deduction is entered", () => {
    render(<RefundDepositModal {...defaultProps} />);

    // Nhập khấu trừ 200,000 đ
    const deductionInput = screen.getAllByRole("textbox")[0];
    fireEvent.change(deductionInput, { target: { value: "200.000" } });

    // Lý do khấu trừ xuất hiện
    expect(screen.getByPlaceholderText(/VD: Giặt tẩy vết bẩn cà phê/i)).toBeInTheDocument();
  });

  it("switches to BANK_TRANSFER and shows bank fields", () => {
    render(<RefundDepositModal {...defaultProps} />);

    const bankRadio = screen.getByLabelText(/Chuyển khoản \(VietQR\)/i);
    fireEvent.click(bankRadio);

    expect(screen.getByPlaceholderText(/VD: Vietcombank, Techcombank, MBBank.../i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/Nhập số tài khoản ngân hàng của khách.../i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/VD: NGUYEN MAI ANH/i)).toBeInTheDocument();
  });

  it("blocks submission if BANK_TRANSFER is selected but bank fields are empty", async () => {
    const onConfirm = vi.fn().mockResolvedValue(undefined);
    render(<RefundDepositModal {...defaultProps} onConfirm={onConfirm} />);

    const bankRadio = screen.getByLabelText(/Chuyển khoản \(VietQR\)/i);
    fireEvent.click(bankRadio);

    // Bỏ trống ngân hàng và submit
    const submitBtn = screen.getByRole("button", { name: "Xác nhận hoàn cọc & Đóng đơn" });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByText(/Vui lòng nhập đầy đủ thông tin tài khoản ngân hàng/i)).toBeInTheDocument();
      expect(onConfirm).not.toHaveBeenCalled();
    });
  });

  it("submits valid cash refund successfully", async () => {
    const onConfirm = vi.fn().mockResolvedValue(undefined);
    render(<RefundDepositModal {...defaultProps} onConfirm={onConfirm} />);

    const noteInput = screen.getByPlaceholderText(/Nhập ghi chú thêm nếu có/i);
    fireEvent.change(noteInput, { target: { value: "Khách nhận tiền mặt đủ" } });

    const submitBtn = screen.getByRole("button", { name: "Xác nhận hoàn cọc & Đóng đơn" });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(onConfirm).toHaveBeenCalledWith({
        bookingId: 10,
        refundAmount: 1000000,
        deductionAmount: undefined,
        deductionReason: undefined,
        paymentMethod: "CASH",
        bankName: undefined,
        bankAccountNumber: undefined,
        bankAccountHolder: undefined,
        bankTransactionId: undefined,
        note: "Khách nhận tiền mặt đủ",
      });
    });
  });

  it("submits valid bank transfer refund with deduction successfully", async () => {
    const onConfirm = vi.fn().mockResolvedValue(undefined);
    render(<RefundDepositModal {...defaultProps} onConfirm={onConfirm} />);

    // Nhập khấu trừ 150,000 đ
    const textboxes = screen.getAllByRole("textbox");
    fireEvent.change(textboxes[0], { target: { value: "150.000" } });

    // Nhập lý do khấu trừ
    const reasonInput = screen.getByPlaceholderText(/VD: Giặt tẩy vết bẩn cà phê/i);
    fireEvent.change(reasonInput, { target: { value: "Khấu trừ giặt bẩn" } });

    // Chọn chuyển khoản
    const bankRadio = screen.getByLabelText(/Chuyển khoản \(VietQR\)/i);
    fireEvent.click(bankRadio);

    // Nhập thông tin ngân hàng
    const bankNameInput = screen.getByPlaceholderText(/VD: Vietcombank, Techcombank, MBBank.../i);
    fireEvent.change(bankNameInput, { target: { value: "MBBank" } });

    const accountNumberInput = screen.getByPlaceholderText(/Nhập số tài khoản ngân hàng của khách.../i);
    fireEvent.change(accountNumberInput, { target: { value: "0987654321" } });

    const accountHolderInput = screen.getByPlaceholderText(/VD: NGUYEN MAI ANH/i);
    fireEvent.change(accountHolderInput, { target: { value: "NGUYEN MAI ANH" } });

    const submitBtn = screen.getByRole("button", { name: "Xác nhận hoàn cọc & Đóng đơn" });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(onConfirm).toHaveBeenCalledWith({
        bookingId: 10,
        refundAmount: 850000,
        deductionAmount: 150000,
        deductionReason: "Khấu trừ giặt bẩn",
        paymentMethod: "BANK_TRANSFER",
        bankName: "MBBank",
        bankAccountNumber: "0987654321",
        bankAccountHolder: "NGUYEN MAI ANH",
        bankTransactionId: undefined,
        note: undefined,
      });
    });
  });

  it("calls onClose when cancel button is clicked", () => {
    const onClose = vi.fn();
    render(<RefundDepositModal {...defaultProps} onClose={onClose} />);

    const cancelBtn = screen.getByRole("button", { name: "Hủy" });
    fireEvent.click(cancelBtn);

    expect(onClose).toHaveBeenCalled();
  });

  it("auto-populates deductionAmount and suggestedRefundAmount when totalDamages exists", () => {
    const depositWithDamages: DepositBalanceResponse = {
      ...mockDepositBalance,
      totalDepositCollected: 1000000,
      netAvailableRefund: 1000000,
      totalDamages: 250000,
      suggestedRefundAmount: 750000,
    };

    render(<RefundDepositModal {...defaultProps} depositBalance={depositWithDamages} />);

    // Khấu trừ tự điền 250.000 đ
    expect(screen.getByDisplayValue("250.000")).toBeInTheDocument();
    // Lý do mặc định
    expect(screen.getByDisplayValue("Khấu trừ hư hại / phụ phí trễ hạn")).toBeInTheDocument();
    // Số tiền thực hoàn tự điền 750.000 đ
    expect(screen.getByDisplayValue("750.000")).toBeInTheDocument();
  });

  it("shows excess warning when totalDamages exceeds netAvailableRefund", () => {
    const depositWithExcessDamages: DepositBalanceResponse = {
      ...mockDepositBalance,
      totalDepositCollected: 500000,
      netAvailableRefund: 500000,
      totalDamages: 800000,
      suggestedRefundAmount: 0,
    };

    render(<RefundDepositModal {...defaultProps} depositBalance={depositWithExcessDamages} />);

    expect(screen.getByText(/vượt quá số tiền cọc khả dụng/i)).toBeInTheDocument();
  });
});
