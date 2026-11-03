import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AddDamageModal } from "./AddDamageModal";
import { BookingItemResponse } from "../../../../types/booking";
import { uploadService } from "../../../../services/upload.service";
import { damageService } from "../../../../services/damage.service";
import "../../../../i18n";

vi.mock("../../../../services/upload.service", () => ({
  uploadService: {
    uploadImage: vi.fn(),
  },
}));

vi.mock("../../../../services/damage.service", () => ({
  damageService: {
    calculateLateFee: vi.fn(),
  },
}));

describe("AddDamageModal", () => {
  let queryClient: QueryClient;

  const mockItems: BookingItemResponse[] = [
    {
      id: 101,
      productItemId: 201,
      productItemCode: "DRESS-001",
      productName: "Đầm dạ hội đỏ Ruby",
      variantSize: "M",
      variantColor: "Đỏ",
      rentalStartDate: "2026-11-01",
      rentalEndDate: "2026-11-03",
      rentalPrice: 500000,
      depositPrice: 1000000,
    },
  ];

  const defaultProps = {
    open: true,
    bookingId: 10,
    bookingCode: "BK-20261101-0001",
    items: mockItems,
    loading: false,
    onClose: vi.fn(),
    onConfirm: vi.fn().mockResolvedValue(undefined),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    });
  });

  const renderComponent = (props = defaultProps) => {
    return render(
      <QueryClientProvider client={queryClient}>
        <AddDamageModal {...props} />
      </QueryClientProvider>
    );
  };

  it("renders correctly with item options and form fields", () => {
    renderComponent();

    expect(screen.getByText(/Ghi nhận phụ phí \/ Hư hại - BK-20261101-0001/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Món đồ bị ảnh hưởng/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Loại vi phạm \/ hư hại/i)).toBeInTheDocument();
    expect(screen.getByText("Tải ảnh chụp hiện trạng đối chứng")).toBeInTheDocument();
  });

  it("blocks submission if fee amount is 0", async () => {
    renderComponent();

    const submitBtn = screen.getByRole("button", { name: "Ghi nhận phụ phí / Hư hại" });
    fireEvent.click(submitBtn);

    expect(defaultProps.onConfirm).not.toHaveBeenCalled();
  });

  it("blocks submission if physical damage fee >= 100k without evidence photo (BR-02)", async () => {
    renderComponent();

    // Nhập số tiền 150.000 đ
    const currencyInput = screen.getAllByRole("textbox")[0];
    fireEvent.change(currencyInput, { target: { value: "150.000" } });

    const submitBtn = screen.getByRole("button", { name: "Ghi nhận phụ phí / Hư hại" });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(
        screen.getByText(/Bồi thường hư hỏng vật lý từ 100.000 đ trở lên bắt buộc phải đính kèm ảnh bằng chứng/i)
      ).toBeInTheDocument();
      expect(defaultProps.onConfirm).not.toHaveBeenCalled();
    });
  });

  it("allows image upload and removes image correctly", async () => {
    vi.mocked(uploadService.uploadImage).mockResolvedValueOnce("https://cdn.chickiestudio.com/evidence1.jpg");
    renderComponent();

    const file = new File(["fake-image"], "stain.jpg", { type: "image/jpeg" });
    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;

    fireEvent.change(fileInput, { target: { files: [file] } });

    await waitFor(() => {
      expect(uploadService.uploadImage).toHaveBeenCalledWith(file);
      expect(screen.getByAltText("Evidence")).toBeInTheDocument();
    });

    // Bấm xóa ảnh
    const removeBtn = screen.getByRole("button", { name: "remove-evidence-image" });
    fireEvent.click(removeBtn);

    expect(screen.queryByAltText("Evidence")).not.toBeInTheDocument();
    expect(screen.getByText("Tải ảnh chụp hiện trạng đối chứng")).toBeInTheDocument();
  });

  it("calculates and applies late fee suggestion when LATE_RETURN is selected", async () => {
    vi.mocked(damageService.calculateLateFee).mockResolvedValueOnce({
      bookingId: 10,
      bookingCode: "BK-20261101-0001",
      rentalStartDate: "2026-11-01",
      rentalEndDate: "2026-11-03",
      actualReturnTime: "2026-11-05T15:00:00",
      daysLate: 2,
      dailyRentalRate: 250000,
      suggestedLateFee: 250000,
      eligibleForGracePeriod: false,
      explanation: "Đơn thuê trễ 2 ngày, mức phạt 50% đơn giá ngày",
    });

    renderComponent();

    const typeSelect = screen.getByLabelText(/Loại vi phạm \/ hư hại/i);
    fireEvent.change(typeSelect, { target: { value: "LATE_RETURN" } });

    await waitFor(() => {
      expect(screen.getByText("Đề xuất phạt trả trễ")).toBeInTheDocument();
      expect(screen.getByText(/Đơn thuê trễ 2 ngày, mức phạt 50% đơn giá ngày/i)).toBeInTheDocument();
    });

    const applyBtn = screen.getByRole("button", { name: /Áp dụng mức phạt gợi ý/i });
    fireEvent.click(applyBtn);

    // Xác minh số tiền và mô tả được điền tự động
    expect(screen.getByDisplayValue("250.000")).toBeInTheDocument();
    expect(screen.getByDisplayValue("Đơn thuê trễ 2 ngày, mức phạt 50% đơn giá ngày")).toBeInTheDocument();
  });

  it("submits valid damage report with photo successfully", async () => {
    vi.mocked(uploadService.uploadImage).mockResolvedValueOnce("https://cdn.chickiestudio.com/evidence1.jpg");
    renderComponent();

    // Nhập số tiền 150.000 đ
    const currencyInput = screen.getAllByRole("textbox")[0];
    fireEvent.change(currencyInput, { target: { value: "150.000" } });

    // Tải ảnh
    const file = new File(["fake-image"], "stain.jpg", { type: "image/jpeg" });
    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    fireEvent.change(fileInput, { target: { files: [file] } });

    await waitFor(() => {
      expect(screen.getByAltText("Evidence")).toBeInTheDocument();
    });

    // Nhập mô tả
    const descTextarea = screen.getByPlaceholderText(/Mô tả chi tiết tình trạng rách/i);
    fireEvent.change(descTextarea, { target: { value: "Ố trà sữa vạt áo trước" } });

    // Submit
    const submitBtn = screen.getByRole("button", { name: "Ghi nhận phụ phí / Hư hại" });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(defaultProps.onConfirm).toHaveBeenCalledWith({
        bookingId: 10,
        bookingItemId: 101,
        damageType: "STAIN_HEAVY",
        feeAmount: 150000,
        description: "Ố trà sữa vạt áo trước",
        evidenceImageUrl: "https://cdn.chickiestudio.com/evidence1.jpg",
      });
    });
  });

  it("calls onClose when cancel button is clicked", () => {
    renderComponent();

    const cancelBtn = screen.getByRole("button", { name: "Hủy" });
    fireEvent.click(cancelBtn);

    expect(defaultProps.onClose).toHaveBeenCalled();
  });
});
