import { expect, Page, test } from "@playwright/test";

const booking = {
  id: 1,
  bookingCode: "CK-20261226-001",
  customerName: "Minh Thư",
  customerPhone: "0901234567",
  customerEmail: "thu@example.com",
  deliveryMethod: "PICKUP_STORE",
  rentalStartDate: "2026-12-27",
  rentalEndDate: "2026-12-28",
  durationDays: 2,
  status: "DEPOSITED",
  totalRentalPrice: 200000,
  totalDepositPrice: 300000,
  totalAmount: 500000,
  createdAt: "2026-12-26T08:00:00",
  items: [],
  statusHistories: [],
};
const pageOf = (content: unknown[]) => ({ content, totalElements: content.length, totalPages: 1, number: 0, size: 10 });

/** Đăng nhập giả và trả dữ liệu theo đường dẫn; đường dẫn không khai báo trả danh sách rỗng. */
const mockCrm = async (page: Page, role: string, data: Record<string, unknown> = {}) => {
  await page.route("**/api/**", async (route) => {
    const { pathname } = new URL(route.request().url());
    const responses: Record<string, unknown> = {
      "/api/public/auth/refresh": { accessToken: "fake-jwt-token", expiresIn: 3600 },
      "/api/admin/profile": { username: "user", user: { id: 1, username: "user", fullName: "Lan Anh", role, status: "ACTIVE" } },
      ...data,
    };
    await route.fulfill({ json: { success: true, data: responses[pathname] ?? [] } });
  });
};

test.describe("Vận hành cửa hàng", () => {
  test("mở đơn từ việc cần làm trên trang tổng quan", async ({ page }) => {
    await mockCrm(page, "ROLE_ADMIN", {
      "/api/admin/dashboard/summary": { todayDeliverCount: 1, todayReturnCount: 0, overdueCount: 0, expiringHoldCount: 0, totalActiveRentals: 0 },
      "/api/admin/dashboard/action-queue": [{ ...booking, bookingId: 1, isRentalPaid: false }],
      "/api/admin/reports/revenue-summary": {},
      "/api/admin/bookings": pageOf([booking]),
      "/api/admin/bookings/1": booking,
      "/api/admin/payments/booking/1": {},
    });
    await page.goto("/");
    await page.getByRole("button", { name: "Mở đơn" }).click();
    await expect(page).toHaveURL(/\/orders\?view=1/);
    await expect(page.getByRole("dialog").getByText(booking.bookingCode).first()).toBeVisible();
    await expect(page.getByRole("button", { name: "Lập biên bản giao đồ" })).toBeVisible();
  });

  test("nhân viên không thấy và không mở được trang của quản trị viên", async ({ page }) => {
    await mockCrm(page, "ROLE_STAFF");
    await page.goto("/fittings");
    await expect(page.getByRole("heading", { name: "Lịch thử đồ" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Báo cáo" })).toHaveCount(0);
    await page.goto("/reports");
    await expect(page.getByRole("heading", { name: "Báo cáo" })).toHaveCount(0);
  });

  test("tạo mã giảm giá", async ({ page }) => {
    await mockCrm(page, "ROLE_ADMIN");
    await page.goto("/coupons");
    await page.getByRole("button", { name: "Tạo mã giảm giá" }).click();
    await page.getByLabel("Mã", { exact: true }).fill("TET2027");
    const request = page.waitForRequest((item) => item.method() === "POST" && item.url().endsWith("/api/admin/coupons"));
    await page.getByRole("button", { name: "Lưu thay đổi" }).click();
    expect((await request).postDataJSON()).toMatchObject({ code: "TET2027", discountType: "PERCENTAGE" });
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });

  for (const [path, heading] of [
    ["/customers", "Khách hàng"],
    ["/laundry", "Giặt ủi & sửa chữa"],
    ["/combos", "Combo thuê trọn gói"],
    ["/content", "Nội dung website"],
    ["/reports", "Báo cáo"],
  ]) {
    test(`mở trang ${path}`, async ({ page }) => {
      await mockCrm(page, "ROLE_ADMIN", {
        "/api/admin/customers": pageOf([]),
        "/api/admin/posts": pageOf([]),
        "/api/admin/reports/revenue-summary": {},
        "/api/admin/laundry-maintenance/summary": {},
      });
      await page.goto(path);
      await expect(page.getByRole("heading", { name: heading, level: 1 })).toBeVisible();
    });
  }
});
