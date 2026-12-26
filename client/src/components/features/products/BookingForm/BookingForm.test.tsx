import * as React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { axe } from "vitest-axe";
import { BookingForm } from "./BookingForm";
import * as bookingApi from "@/lib/api/booking";
import * as couponApi from "@/lib/api/coupon";
import * as productApi from "@/lib/api/product";
import * as uploadApi from "@/lib/api/upload";
import { mockBooking } from "@/test/fixtures";

const mockPush = vi.fn();

vi.mock("@/i18n/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
  }),
}));

vi.mock("@/lib/api/payment", () => ({
  getVietQr: () => new Promise(() => {}),
  createVnpayUrl: vi.fn(),
}));

const ACCESSORY = {
  id: 90,
  name: "Vòng cổ ngọc trai",
  slug: "vong-co",
  rentalPrice: 50000,
  depositPrice: 100000,
  available: true,
};

const fillCustomer = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.type(screen.getByPlaceholderText("Ví dụ: Nguyễn Quỳnh Anh"), "Trần Hà My");
  await user.type(screen.getByPlaceholderText("Ví dụ: 0912 345 678"), "0988776655");
  await user.type(screen.getByPlaceholderText("Ví dụ: quynhanh@gmail.com"), "my@example.com");
};

const renderDress = (variants = mockVariants) =>
  render(
    <BookingForm
      productId={1}
      productName="Váy Dạ Hội Sparkle"
      rentalPrice={200000}
      depositPrice={500000}
      variants={variants}
    />
  );

const mockVariants = [
  { id: 1, size: "S", color: "Trắng", sku: "SKU-S" },
  { id: 2, size: "M", color: "Đỏ", sku: "SKU-M" },
];

describe("BookingForm component", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    mockPush.mockClear();
  });

  it("renders correctly with product pricing", () => {
    render(
      <BookingForm
        productId={1}
        productName="Váy Dạ Hội Sparkle"
        rentalPrice={200000}
        depositPrice={500000}
        variants={mockVariants}
      />
    );

    expect(screen.getByText("Đặt Lịch Thuê & Thử Váy")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Xác Nhận Đặt Thuê Ngay" })
    ).toBeInTheDocument();
  });

  it("shows error when submitting without required customer info", async () => {
    const user = userEvent.setup();
    render(
      <BookingForm
        productId={1}
        productName="Váy Dạ Hội Sparkle"
        rentalPrice={200000}
        depositPrice={500000}
      />
    );

    const submitBtn = screen.getByRole("button", {
      name: "Xác Nhận Đặt Thuê Ngay",
    });
    await user.click(submitBtn);

    expect(
      screen.getByText("Vui lòng nhập đầy đủ họ và tên người thuê.")
    ).toBeInTheDocument();
  });

  it("shows error when email is missing or invalid", async () => {
    const user = userEvent.setup();
    render(
      <BookingForm
        productId={1}
        productName="Váy Dạ Hội Sparkle"
        rentalPrice={200000}
        depositPrice={500000}
      />
    );

    const nameInput = screen.getByPlaceholderText("Ví dụ: Nguyễn Quỳnh Anh");
    const phoneInput = screen.getByPlaceholderText("Ví dụ: 0912 345 678");
    const emailInput = screen.getByPlaceholderText("Ví dụ: quynhanh@gmail.com");

    await user.type(nameInput, "Nguyễn Mai Anh");
    await user.type(phoneInput, "0912345678");
    await user.type(emailInput, "invalid-email");

    const submitBtn = screen.getByRole("button", {
      name: "Xác Nhận Đặt Thuê Ngay",
    });
    await user.click(submitBtn);

    expect(
      screen.getByText("Vui lòng nhập địa chỉ email hợp lệ để nhận thông báo và mã VietQR.")
    ).toBeInTheDocument();
  });

  it("submits successfully and opens modal when all info is provided", async () => {
    const user = userEvent.setup();
    vi.spyOn(bookingApi, "createBooking").mockResolvedValueOnce({
      id: 1,
      bookingCode: "BK20261025-TEST",
      customerName: "Trần Hà My",
      customerPhone: "0988776655",
      deliveryMethod: "PICKUP_STORE",
      rentalStartDate: "2026-11-10",
      rentalEndDate: "2026-11-11",
      durationDays: 2,
      status: "PENDING",
      totalRentalPrice: 400000,
      totalDepositPrice: 500000,
      totalAmount: 900000,
      createdAt: new Date().toISOString(),
      items: [],
    });

    render(
      <BookingForm
        productId={1}
        productName="Váy Dạ Hội Sparkle"
        rentalPrice={200000}
        depositPrice={500000}
        variants={mockVariants}
      />
    );

    const nameInput = screen.getByPlaceholderText("Ví dụ: Nguyễn Quỳnh Anh");
    const phoneInput = screen.getByPlaceholderText("Ví dụ: 0912 345 678");
    const emailInput = screen.getByPlaceholderText("Ví dụ: quynhanh@gmail.com");

    await user.type(nameInput, "Trần Hà My");
    await user.type(phoneInput, "0988776655");
    await user.type(emailInput, "tranhamy@gmail.com");

    const submitBtn = screen.getByRole("button", {
      name: "Xác Nhận Đặt Thuê Ngay",
    });
    await user.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByText("Đặt Lịch Thuê Thành Công!")).toBeInTheDocument();
    });

    expect(screen.getByText("BK20261025-TEST")).toBeInTheDocument();
    expect(screen.getByText(/Trần Hà My - 0988776655/i)).toBeInTheDocument();

    // Close modal
    const closeBtn = screen.getByRole("button", { name: "Đóng" });
    await user.click(closeBtn);
    expect(
      screen.queryByText("Đặt Lịch Thuê Thành Công!")
    ).not.toBeInTheDocument();
  });

  it("handles delivery method toggle and requires address when ship to address is selected", async () => {
    const user = userEvent.setup();
    render(
      <BookingForm
        productId={1}
        productName="Váy Dạ Hội Sparkle"
        rentalPrice={200000}
        depositPrice={500000}
      />
    );

    // Initial state: PICKUP_STORE
    expect(
      screen.queryByPlaceholderText(
        "Số nhà, tên đường, ngõ ngách, phường/xã, quận..."
      )
    ).not.toBeInTheDocument();

    // Switch to SHIP_TO_ADDRESS
    const shipBtn = screen.getByRole("button", { name: /Giao hàng tận nơi/i });
    await user.click(shipBtn);

    expect(
      screen.getByPlaceholderText(
        "Số nhà, tên đường, ngõ ngách, phường/xã, quận..."
      )
    ).toBeInTheDocument();

    // Fill customer info without address
    const nameInput = screen.getByPlaceholderText("Ví dụ: Nguyễn Quỳnh Anh");
    const phoneInput = screen.getByPlaceholderText("Ví dụ: 0912 345 678");
    const emailInput = screen.getByPlaceholderText("Ví dụ: quynhanh@gmail.com");
    await user.type(nameInput, "Nguyễn Văn A");
    await user.type(phoneInput, "0912345678");
    await user.type(emailInput, "nguyenvana@gmail.com");

    const submitBtn = screen.getByRole("button", {
      name: "Xác Nhận Đặt Thuê Ngay",
    });
    await user.click(submitBtn);

    expect(
      screen.getByText("Vui lòng cung cấp địa chỉ giao hàng chi tiết.")
    ).toBeInTheDocument();
  });

  it("displays server error message when API fails with conflict", async () => {
    const user = userEvent.setup();
    vi.spyOn(bookingApi, "createBooking").mockRejectedValueOnce(
      new Error("Sản phẩm đã kín lịch trong khoảng thời gian đã chọn")
    );

    render(
      <BookingForm
        productId={1}
        productName="Váy Dạ Hội Sparkle"
        rentalPrice={200000}
        depositPrice={500000}
        variants={mockVariants}
      />
    );

    const nameInput = screen.getByPlaceholderText("Ví dụ: Nguyễn Quỳnh Anh");
    const phoneInput = screen.getByPlaceholderText("Ví dụ: 0912 345 678");
    const emailInput = screen.getByPlaceholderText("Ví dụ: quynhanh@gmail.com");

    await user.type(nameInput, "Lê Thị B");
    await user.type(phoneInput, "0987654321");
    await user.type(emailInput, "lethib@gmail.com");

    const submitBtn = screen.getByRole("button", {
      name: "Xác Nhận Đặt Thuê Ngay",
    });
    await user.click(submitBtn);

    await waitFor(() => {
      expect(
        screen.getByText("Sản phẩm đã kín lịch trong khoảng thời gian đã chọn")
      ).toBeInTheDocument();
    });
  });

  it("navigates to receipt page when clicking xem hóa đơn chi tiết", async () => {
    const user = userEvent.setup();
    vi.spyOn(bookingApi, "createBooking").mockResolvedValueOnce({
      id: 1,
      bookingCode: "BK20261025-RECEIPT",
      customerName: "Trần Hà My",
      customerPhone: "0988776655",
      deliveryMethod: "PICKUP_STORE",
      rentalStartDate: "2026-11-10",
      rentalEndDate: "2026-11-11",
      durationDays: 2,
      status: "PENDING",
      totalRentalPrice: 400000,
      totalDepositPrice: 500000,
      totalAmount: 900000,
      createdAt: new Date().toISOString(),
      items: [],
    });

    render(
      <BookingForm
        productId={1}
        productName="Váy Dạ Hội Sparkle"
        rentalPrice={200000}
        depositPrice={500000}
        variants={mockVariants}
      />
    );

    const nameInput = screen.getByPlaceholderText("Ví dụ: Nguyễn Quỳnh Anh");
    const phoneInput = screen.getByPlaceholderText("Ví dụ: 0912 345 678");
    const emailInput = screen.getByPlaceholderText("Ví dụ: quynhanh@gmail.com");

    await user.type(nameInput, "Trần Hà My");
    await user.type(phoneInput, "0988776655");
    await user.type(emailInput, "tranhamy@gmail.com");

    const submitBtn = screen.getByRole("button", {
      name: "Xác Nhận Đặt Thuê Ngay",
    });
    await user.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByText("BK20261025-RECEIPT")).toBeInTheDocument();
    });

    const viewReceiptBtn = screen.getByRole("button", {
      name: /Xem hóa đơn chi tiết/i,
    });
    await user.click(viewReceiptBtn);

    expect(mockPush).toHaveBeenCalledWith(
      "/booking/success/BK20261025-RECEIPT"
    );
  });

  it("has no accessibility violations", async () => {
    const { container } = render(
      <BookingForm
        productId={1}
        productName="Váy Dạ Hội Sparkle"
        rentalPrice={200000}
        depositPrice={500000}
        variants={mockVariants}
      />
    );
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });

  it("renders correctly for CAMERA pillar with equipment wording and combo options", () => {
    const cameraVariants = [
      { id: 1, size: "Bộ Kit Tiêu Chuẩn", color: "Đen Canon", sku: "R50-KIT" },
      {
        id: 2,
        size: "Combo 2 Pin + Thẻ 64GB",
        color: "Đen Canon",
        sku: "R50-COMBO",
      },
    ];

    render(
      <BookingForm
        productId={7}
        productName="Canon EOS R50"
        rentalPrice={270000}
        depositPrice={1800000}
        variants={cameraVariants}
        pillar="CAMERA"
      />
    );

    expect(screen.getByText("Đặt Thuê Máy Ảnh & Thiết Bị")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Xác Nhận Thuê Thiết Bị" })
    ).toBeInTheDocument();
    expect(screen.getByText(/Phiên bản \/ Bộ Combo:/i)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Combo 2 Pin + Thẻ 64GB" })
    ).toBeInTheDocument();
  });

  it("renders correctly for PHOTOGRAPHY pillar with package scale and session wording", () => {
    const photographyVariants = [
      { id: 1, size: "Cá nhân (1 người)", color: "Tone Nàng Thơ", sku: "DV-1" },
      { id: 2, size: "Cặp đôi (2 người)", color: "Tone Nàng Thơ", sku: "DV-2" },
    ];

    render(
      <BookingForm
        productId={9}
        productName="Gói Chụp Ngoại Cảnh Nàng Thơ"
        rentalPrice={890000}
        depositPrice={300000}
        variants={photographyVariants}
        pillar="PHOTOGRAPHY"
      />
    );

    expect(screen.getByText("Đăng Ký & Đặt Lịch Chụp Ảnh")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Xác Nhận Đặt Lịch Chụp" })
    ).toBeInTheDocument();
    expect(screen.getByText(/Quy mô gói chụp:/i)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Cặp đôi (2 người)" })
    ).toBeInTheDocument();
  });

  it("opens size guide modal and toggles calendar visibility", async () => {
    const user = userEvent.setup();
    render(
      <BookingForm
        productId={1}
        productName="Váy Dạ Hội Sparkle"
        rentalPrice={200000}
        depositPrice={500000}
        variants={mockVariants}
      />
    );

    // Open size guide modal
    const sizeGuideBtn = screen.getByRole("button", {
      name: /Bảng quy đổi kích cỡ/i,
    });
    await user.click(sizeGuideBtn);
    expect(screen.getByRole("dialog")).toBeInTheDocument();

    // Close size guide modal
    const closeGuideBtn = screen.getByRole("button", { name: "Đóng modal" });
    await user.click(closeGuideBtn);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    // Toggle calendar visibility
    const toggleCalendarBtn = screen.getByRole("button", {
      name: "Thu gọn lịch",
    });
    await user.click(toggleCalendarBtn);
    expect(
      screen.getByRole("button", { name: "Xem lịch trống" })
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Xem lịch trống" }));
    expect(
      screen.getByRole("button", { name: "Thu gọn lịch" })
    ).toBeInTheDocument();
  });

  it("handles color selection and size selection from modal", async () => {
    const user = userEvent.setup();
    render(
      <BookingForm
        productId={1}
        productName="Váy Dạ Hội Sparkle"
        rentalPrice={200000}
        depositPrice={500000}
        variants={mockVariants}
      />
    );

    // Click color option
    const redColorBtn = screen.getByRole("button", { name: "Đỏ" });
    await user.click(redColorBtn);
    expect(redColorBtn).toHaveClass("border-burgundy");

    // Open size guide and select size M
    const sizeGuideBtn = screen.getByRole("button", {
      name: /Bảng quy đổi kích cỡ/i,
    });
    await user.click(sizeGuideBtn);

    const chooseMBtn = screen.getByRole("button", { name: "Chọn M" });
    await user.click(chooseMBtn);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("copies booking code in success modal", async () => {
    const user = userEvent.setup();
    vi.spyOn(bookingApi, "createBooking").mockResolvedValueOnce({
      id: 1,
      bookingCode: "BK20261025-COPY",
      customerName: "Trần Hà My",
      customerPhone: "0988776655",
      deliveryMethod: "PICKUP_STORE",
      rentalStartDate: "2026-11-10",
      rentalEndDate: "2026-11-11",
      durationDays: 2,
      status: "PENDING",
      totalRentalPrice: 400000,
      totalDepositPrice: 500000,
      totalAmount: 900000,
      createdAt: new Date().toISOString(),
      items: [],
    });

    const writeTextMock = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: writeTextMock,
      },
      writable: true,
      configurable: true,
    });

    render(
      <BookingForm
        productId={1}
        productName="Váy Dạ Hội Sparkle"
        rentalPrice={200000}
        depositPrice={500000}
        variants={mockVariants}
      />
    );

    const nameInput = screen.getByPlaceholderText("Ví dụ: Nguyễn Quỳnh Anh");
    const phoneInput = screen.getByPlaceholderText("Ví dụ: 0912 345 678");
    const emailInput = screen.getByPlaceholderText("Ví dụ: quynhanh@gmail.com");
    await user.type(nameInput, "Trần Hà My");
    await user.type(phoneInput, "0988776655");
    await user.type(emailInput, "tranhamy@gmail.com");

    const submitBtn = screen.getByRole("button", {
      name: "Xác Nhận Đặt Thuê Ngay",
    });
    await user.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByText("BK20261025-COPY")).toBeInTheDocument();
    });

    const copyBtn = screen.getByTitle("Sao chép mã");
    await user.click(copyBtn);
    expect(navigator.clipboard.writeText).toHaveBeenCalledWith("BK20261025-COPY");
  });

  it("tính ngày thuê gồm cả ngày nhận và ngày trả như máy chủ", () => {
    renderDress();
    const start = screen.getByLabelText("Từ ngày") as HTMLInputElement;
    const end = screen.getByLabelText("Đến ngày") as HTMLInputElement;
    const days = Math.round((Date.parse(end.value) - Date.parse(start.value)) / 86400000) + 1;
    const total = new Intl.NumberFormat("vi-VN").format(200000 * days + 500000);
    expect(screen.getByText(`${total}đ`)).toBeInTheDocument();
  });

  it("không gửi đơn khi sản phẩm chưa có biến thể", async () => {
    const user = userEvent.setup();
    const createSpy = vi.spyOn(bookingApi, "createBooking");
    renderDress([]);
    await fillCustomer(user);
    await user.click(screen.getByRole("button", { name: "Xác Nhận Đặt Thuê Ngay" }));
    expect(await screen.findByText(/chưa có mẫu để đặt/)).toBeInTheDocument();
    expect(createSpy).not.toHaveBeenCalled();
  });

  it("gửi kèm phụ kiện và mã giảm giá đã áp dụng", async () => {
    const user = userEvent.setup();
    vi.spyOn(productApi, "getRecommendedAccessories").mockResolvedValue([
      ACCESSORY,
      { ...ACCESSORY, id: 91, name: "Túi cầm tay", available: false },
    ]);
    const applySpy = vi
      .spyOn(couponApi, "applyCoupon")
      .mockResolvedValue({ code: "WELCOME10", discountAmount: 30000, finalAmount: 0 });
    const createSpy = vi.spyOn(bookingApi, "createBooking").mockResolvedValue(mockBooking);
    renderDress();

    await user.click(await screen.findByRole("checkbox", { name: /Vòng cổ ngọc trai/ }));
    expect(screen.getByRole("checkbox", { name: /Túi cầm tay/ })).toBeDisabled();

    await user.click(screen.getByRole("button", { name: "Áp dụng" }));
    expect(screen.getByText("Vui lòng nhập mã giảm giá.")).toBeInTheDocument();
    await user.type(screen.getByLabelText("Mã giảm giá"), "welcome10{Enter}");
    expect(screen.getByText(/số điện thoại hợp lệ trước khi áp dụng/)).toBeInTheDocument();

    await fillCustomer(user);
    await user.click(screen.getByRole("button", { name: "Áp dụng" }));
    expect(await screen.findByText(/Đã áp dụng WELCOME10/)).toBeInTheDocument();
    expect(applySpy).toHaveBeenCalledWith("WELCOME10", expect.any(Number), "0988776655");
    expect(screen.getByText("-30.000đ")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Xác Nhận Đặt Thuê Ngay" }));
    await waitFor(() =>
      expect(createSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          variantId: 1,
          accessoryProductIds: [90],
          couponCode: "WELCOME10",
        })
      )
    );
  });

  it("bỏ mã giảm giá khi tiền thuê thay đổi và báo lỗi mã không hợp lệ", async () => {
    const user = userEvent.setup();
    vi.spyOn(productApi, "getRecommendedAccessories").mockResolvedValue([ACCESSORY]);
    vi.spyOn(couponApi, "applyCoupon")
      .mockResolvedValueOnce({ code: "WELCOME10", discountAmount: 30000, finalAmount: 0 })
      .mockRejectedValueOnce(new Error("mất mạng"));
    renderDress();
    await fillCustomer(user);
    await user.type(screen.getByLabelText("Mã giảm giá"), "WELCOME10");
    await user.click(screen.getByRole("button", { name: "Áp dụng" }));
    await screen.findByText(/Đã áp dụng WELCOME10/);

    await user.click(screen.getByRole("checkbox", { name: /Vòng cổ ngọc trai/ }));
    expect(await screen.findByText(/vui lòng áp dụng lại mã giảm giá/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Áp dụng" }));
    expect(await screen.findByText(/Không áp dụng được mã giảm giá/)).toBeInTheDocument();
  });

  it("yêu cầu ảnh thẻ khi chọn ưu đãi học sinh, sinh viên", async () => {
    const user = userEvent.setup();
    URL.createObjectURL = vi.fn(() => "blob:the");
    vi.spyOn(uploadApi, "uploadImage").mockResolvedValue("/uploads/images/the.jpg");
    const createSpy = vi.spyOn(bookingApi, "createBooking").mockResolvedValue(mockBooking);
    const { container } = renderDress();
    await fillCustomer(user);
    await user.click(screen.getByRole("checkbox", { name: /Tôi là học sinh, sinh viên/ }));
    expect(screen.queryByLabelText("Mã giảm giá")).not.toBeInTheDocument();

    const submit = screen.getByRole("button", { name: "Xác Nhận Đặt Thuê Ngay" });
    await user.click(submit);
    expect(await screen.findByText(/Vui lòng tải ảnh thẻ/)).toBeInTheDocument();
    expect(createSpy).not.toHaveBeenCalled();

    const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement;
    await user.upload(fileInput, new File(["x"], "the.jpg", { type: "image/jpeg" }));
    await user.click(submit);
    await waitFor(() =>
      expect(createSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          studentDiscount: true,
          studentCardImageUrl: "/uploads/images/the.jpg",
        })
      )
    );
  });
});
