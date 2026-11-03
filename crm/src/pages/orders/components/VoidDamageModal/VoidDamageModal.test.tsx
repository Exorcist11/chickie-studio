import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { VoidDamageModal } from "./VoidDamageModal";
import { DamageResponse } from "../../../../types/damage";
import "../../../../i18n";

describe("VoidDamageModal", () => {
  const mockDamage: DamageResponse = {
    id: 1,
    damageCode: "DMG-20261103-0001",
    bookingId: 10,
    bookingCode: "BK-20261101-0001",
    bookingItemId: 5,
    itemCode: "ITM-001",
    productName: "Váy dạ hội đỏ",
    damageType: "STAIN_HEAVY",
    feeAmount: 150000,
    status: "ACTIVE",
    createdBy: "staff_chic",
    createdAt: "2026-11-03T10:00:00",
  };

  const defaultProps = {
    open: true,
    damage: mockDamage,
    loading: false,
    onClose: vi.fn(),
    onConfirm: vi.fn().mockResolvedValue(undefined),
  };

  it("renders correctly with damage information and warning", () => {
    render(<VoidDamageModal {...defaultProps} />);

    expect(screen.getAllByText("Hủy biên bản phụ phí / hư hại").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("DMG-20261103-0001")).toBeInTheDocument();
    expect(screen.getByText("150.000 ₫")).toBeInTheDocument();
    expect(screen.getByText("Ố bẩn nặng cần giặt khô tẩy điểm")).toBeInTheDocument();
    expect(screen.getByText("staff_chic")).toBeInTheDocument();
  });

  it("returns null when damage is null", () => {
    const { container } = render(<VoidDamageModal {...defaultProps} damage={null} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("disables submit button and shows error if reason is under 5 characters", async () => {
    render(<VoidDamageModal {...defaultProps} />);

    const textarea = screen.getByPlaceholderText(/Nhập tối thiểu 5 ký tự lý do hủy/i);
    fireEvent.change(textarea, { target: { value: "abc" } });

    const submitBtn = screen.getByRole("button", { name: "Hủy biên bản" });
    expect(submitBtn).toBeDisabled();
  });

  it("submits valid cancellation reason successfully", async () => {
    render(<VoidDamageModal {...defaultProps} />);

    const textarea = screen.getByPlaceholderText(/Nhập tối thiểu 5 ký tự lý do hủy/i);
    fireEvent.change(textarea, { target: { value: "Nhân viên ghi nhận nhầm mã sản phẩm" } });

    const submitBtn = screen.getByRole("button", { name: "Hủy biên bản" });
    expect(submitBtn).not.toBeDisabled();
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(defaultProps.onConfirm).toHaveBeenCalledWith(1, "Nhân viên ghi nhận nhầm mã sản phẩm");
    });
  });

  it("calls onClose when cancel button is clicked", () => {
    render(<VoidDamageModal {...defaultProps} />);

    const cancelBtn = screen.getByRole("button", { name: "Hủy" });
    fireEvent.click(cancelBtn);

    expect(defaultProps.onClose).toHaveBeenCalled();
  });
});
