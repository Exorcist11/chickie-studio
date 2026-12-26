import * as React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { cancelFitting, createFitting, getFittingSlots } from "@/lib/api/fitting";
import { ApiError } from "@/lib/api/http";
import { FittingAppointment } from "@/types/fitting";
import { ProductListItem } from "@/types/product";
import { FittingCancelForm, FittingForm } from ".";
import { FittingLink } from "./FittingLink";

vi.mock("@/lib/api/fitting", () => ({
  cancelFitting: vi.fn(), createFitting: vi.fn(), getFittingSlots: vi.fn(),
}));

const PRODUCTS = Array.from({ length: 6 }, (_, index) => ({
  id: index + 1, name: `Váy ${index + 1}`, slug: `vay-${index + 1}`, productCode: `V${index + 1}`,
  rentalPrice: 100000, depositPrice: 0, status: "ACTIVE",
})) as ProductListItem[];

const APPOINTMENT: FittingAppointment = {
  id: 1, appointmentCode: "FIT-1", customerName: "Trần My", appointmentDate: "2026-12-30",
  timeSlot: "10:00", status: "CONFIRMED", wishlist: [],
};

describe("FittingForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getFittingSlots).mockResolvedValue([
      { timeSlot: "09:00", remaining: 0, available: false },
      { timeSlot: "10:00", remaining: 2, available: true },
    ]);
  });

  it("đặt lịch với mẫu mở sẵn, tải lại khung giờ khi bị trùng", async () => {
    const user = userEvent.setup();
    vi.mocked(createFitting)
      .mockRejectedValueOnce(new ApiError("Khung giờ đã kín", 409))
      .mockResolvedValueOnce(APPOINTMENT);
    render(<FittingForm products={PRODUCTS} initialProductId={2} />);
    expect(await screen.findByRole("radio", { name: /09:00/ })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Bỏ Váy 2" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Đặt lịch" }));
    expect(await screen.findByText("Vui lòng chọn khung giờ")).toBeInTheDocument();

    await user.click(screen.getByRole("radio", { name: /10:00/ }));
    await user.type(screen.getByLabelText(/Họ và tên/), "Trần My");
    await user.type(screen.getByLabelText(/Số điện thoại/), "0988776655");
    await user.click(screen.getByRole("button", { name: "Đặt lịch" }));
    expect(await screen.findByText("Khung giờ đã kín")).toBeInTheDocument();
    expect(getFittingSlots).toHaveBeenCalledTimes(2);

    await user.click(screen.getByRole("button", { name: "Đặt lịch" }));
    expect(await screen.findByText("FIT-1")).toBeInTheDocument();
    expect(createFitting).toHaveBeenLastCalledWith(
      expect.objectContaining({ timeSlot: "10:00", wishlistProductIds: [2], customerEmail: undefined })
    );
    expect(screen.getByRole("link", { name: "Cần hủy lịch hẹn?" })).toHaveAttribute(
      "href",
      "/dat-lich-thu-do/huy?code=FIT-1"
    );
  });

  it("giới hạn 5 mẫu và bỏ được mẫu đã chọn", async () => {
    render(<FittingForm products={PRODUCTS} initialProductId={99} />);
    const select = screen.getByLabelText("Mẫu muốn thử (tối đa 5)");
    for (const id of [1, 2, 3, 4, 5]) fireEvent.change(select, { target: { value: String(id) } });
    expect(select).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Bỏ Váy 3" }));
    expect(select).toBeEnabled();
    await screen.findByRole("radio", { name: /10:00/ });
  });

  it("báo lỗi khi không tải được khung giờ", async () => {
    vi.mocked(getFittingSlots).mockRejectedValue(new ApiError("", 0));
    render(<FittingForm products={[]} />);
    expect(await screen.findByRole("alert")).toHaveTextContent("Không tải được khung giờ");
  });

  it("đạt chuẩn trợ năng", async () => {
    const { container } = render(<FittingForm products={PRODUCTS} />);
    await screen.findByRole("radio", { name: /10:00/ });
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("FittingCancelForm", () => {
  it("hủy lịch bằng mã và số điện thoại", async () => {
    const user = userEvent.setup();
    vi.mocked(cancelFitting)
      .mockRejectedValueOnce(new ApiError("Không tìm thấy lịch hẹn", 404))
      .mockResolvedValueOnce(APPOINTMENT);
    render(<FittingCancelForm initialCode="FIT-1" />);
    const submit = screen.getByRole("button", { name: "Hủy lịch hẹn" });
    await user.click(submit);
    expect(await screen.findByText("Số điện thoại không hợp lệ")).toBeInTheDocument();
    await user.type(screen.getByLabelText(/Số điện thoại/), "0988776655");
    await user.click(submit);
    expect(await screen.findByText("Không tìm thấy lịch hẹn")).toBeInTheDocument();
    await user.click(submit);
    expect(await screen.findByText("Lịch hẹn đã được hủy.")).toBeInTheDocument();
    expect(cancelFitting).toHaveBeenLastCalledWith("FIT-1", "0988776655");
  });
});

it("FittingLink mở trang đặt lịch kèm sản phẩm", () => {
  render(<FittingLink productId={7} />);
  expect(screen.getByRole("link")).toHaveAttribute("href", "/dat-lich-thu-do?product=7");
});
