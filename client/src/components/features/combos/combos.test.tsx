import * as React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { createComboBooking } from "@/lib/api/combo";
import { ApiError } from "@/lib/api/http";
import { mockBooking } from "@/test/fixtures";
import { Combo } from "@/types/combo";
import { ComboBookingForm, ComboCard } from ".";
import { createComboBookingSchema } from "./comboBooking.schema";

const push = vi.hoisted(() => vi.fn());
vi.mock("@/lib/api/combo", () => ({ createComboBooking: vi.fn() }));
vi.mock("@/i18n/navigation", () => ({
  useRouter: () => ({ push }),
  Link: ({ children, href, ...props }: React.ComponentProps<"a">) => (
    <a href={href} {...props}>{children}</a>
  ),
}));

const COMBO: Combo = {
  id: 3,
  name: "Combo Tết",
  slug: "combo-tet",
  rentalPrice: 400000,
  depositPrice: 1000000,
  originalPrice: 500000,
  savings: 100000,
  itemsCount: 2,
  isActive: true,
  products: [
    {
      id: 1, name: "Áo dài", slug: "ao-dai", categoryType: "COSTUME", rentalPrice: 300000,
      variants: [
        { id: 11, size: "S", color: "Đỏ", sku: "A-S" },
        { id: 12, size: "M", color: "Đỏ", sku: "A-M" },
      ],
    },
    {
      id: 2, name: "Máy ảnh", slug: "may-anh", categoryType: "CAMERA", rentalPrice: 200000,
      variants: [{ id: 21, size: "Tiêu chuẩn", color: "Đen", sku: "M-1" }],
    },
  ],
};

describe("ComboCard", () => {
  it("hiện mức tiết kiệm khi có", () => {
    const { rerender } = render(<ComboCard combo={COMBO} />);
    expect(screen.getByRole("link")).toHaveAttribute("href", "/combo/combo-tet");
    expect(screen.getByText("Tiết kiệm 100.000đ")).toBeInTheDocument();
    rerender(<ComboCard combo={{ ...COMBO, savings: 0 }} />);
    expect(screen.queryByText(/Tiết kiệm/)).not.toBeInTheDocument();
  });
});

describe("ComboBookingForm", () => {
  beforeEach(() => vi.clearAllMocks());

  const submit = () => screen.getByRole("button", { name: "Đặt thuê combo" });

  it("báo các trường còn thiếu", async () => {
    render(<ComboBookingForm combo={COMBO} />);
    await userEvent.setup().click(submit());
    expect(await screen.findByText("Vui lòng chọn size, màu")).toBeInTheDocument();
    expect(screen.getByText("Số điện thoại không hợp lệ")).toBeInTheDocument();
    expect(createComboBooking).not.toHaveBeenCalled();
  });

  it("gửi biến thể theo đúng thứ tự sản phẩm và mở biên nhận", async () => {
    const user = userEvent.setup();
    vi.mocked(createComboBooking)
      .mockRejectedValueOnce(new ApiError("Combo đã kín lịch", 409))
      .mockResolvedValueOnce(mockBooking);
    render(<ComboBookingForm combo={COMBO} />);
    fireEvent.change(screen.getByLabelText("Chọn size, màu: Áo dài"), { target: { value: "12" } });
    await user.type(screen.getByLabelText(/Họ và tên/), "Trần My");
    await user.type(screen.getByLabelText(/Số điện thoại/), "0988 776 655");
    await user.type(screen.getByLabelText(/Email/), "my@example.com");
    fireEvent.change(screen.getByLabelText("Hình thức nhận đồ"), { target: { value: "SHIP_TO_ADDRESS" } });
    await user.click(submit());
    expect(await screen.findByText("Vui lòng nhập địa chỉ giao hàng")).toBeInTheDocument();
    await user.type(screen.getByLabelText(/Địa chỉ giao hàng/), "456 Kim Mã");
    await user.click(submit());
    expect(await screen.findByText("Combo đã kín lịch")).toBeInTheDocument();
    await user.click(submit());
    await waitFor(() => expect(push).toHaveBeenCalledWith("/booking/success/BK20261110-8888"));
    expect(createComboBooking).toHaveBeenLastCalledWith(
      expect.objectContaining({
        comboId: 3,
        variantIds: [12, 21],
        customerPhone: "0988776655",
        deliveryAddress: "456 Kim Mã",
      })
    );
  });

  it("đạt chuẩn trợ năng", async () => {
    const { container } = render(<ComboBookingForm combo={COMBO} />);
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("createComboBookingSchema", () => {
  const schema = createComboBookingSchema((key) => key, "2026-11-10", 7);
  const issuesFor = (rentalStartDate: string, rentalEndDate: string) => {
    const result = schema.safeParse({
      variantIds: ["1"], rentalStartDate, rentalEndDate, customerName: "Trần My",
      customerPhone: "0988776655", customerEmail: "my@example.com",
      deliveryMethod: "PICKUP_STORE", deliveryAddress: "", note: "",
    });
    return result.success ? [] : result.error.issues.map(({ message }) => message);
  };

  it.each([
    ["2026-11-10", "2026-11-16", []],
    ["2026-11-10", "2026-11-17", ["tooLong"]],
    ["2026-11-12", "2026-11-11", ["dateOrder"]],
    ["2026-11-09", "2026-11-10", ["datePast"]],
  ])("kiểm tra khoảng ngày %s đến %s", (start, end, expected) => {
    expect(issuesFor(start, end)).toEqual(expected);
  });
});
