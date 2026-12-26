import { expect, test } from "@playwright/test";
import { fulfillJson } from "./fixtures";

test.describe("Hành trình khách hàng mới (CUS-005, CNT-004, CNT-006, PRM)", () => {
  test("đặt lịch thử đồ rồi hủy lịch (CUS-005)", async ({ page }) => {
    const appointment = {
      id: 1,
      appointmentCode: "FIT-E2E1",
      customerName: "Trần Hà My",
      appointmentDate: "2027-11-01",
      timeSlot: "10:00",
      status: "CONFIRMED",
      wishlist: [],
    };
    await page.route(/fitting-appointments\/available-slots/, (route) =>
      route.fulfill(
        fulfillJson([
          { timeSlot: "09:00", remaining: 0, available: false },
          { timeSlot: "10:00", remaining: 2, available: true },
        ])
      )
    );
    await page.route(/fitting-appointments(\/cancel)?$/, (route) =>
      route.fulfill(fulfillJson(appointment))
    );

    await page.goto("/vi/dat-lich-thu-do");
    await expect(page.getByRole("radio", { name: /09:00/ })).toBeDisabled();
    await page.getByRole("radio", { name: /10:00/ }).click();
    await page.getByLabel(/Họ và tên/).fill("Trần Hà My");
    await page.getByLabel(/Số điện thoại/).fill("0988776655");
    await page.getByRole("button", { name: "Đặt lịch", exact: true }).click();
    await expect(page.getByText("FIT-E2E1")).toBeVisible();

    await page.getByRole("link", { name: "Cần hủy lịch hẹn?" }).click();
    await expect(page.getByLabel(/Mã lịch hẹn/)).toHaveValue("FIT-E2E1");
    await page.getByLabel(/Số điện thoại/).fill("0988776655");
    await page.getByRole("button", { name: "Hủy lịch hẹn" }).click();
    await expect(page.getByText("Lịch hẹn đã được hủy.")).toBeVisible();
  });

  test("gửi đánh giá sau khi thuê (CNT-006)", async ({ page }) => {
    await page.route(/\/api\/public\/bookings\/tracking/, (route) =>
      route.fulfill(fulfillJson({ items: [] }))
    );
    await page.route(/\/api\/public\/reviews$/, (route) => route.fulfill(fulfillJson({ id: 1 })));
    await page.goto("/vi/danh-gia?code=BK20271101-E2E1");
    await expect(page.getByLabel(/Mã đơn thuê/)).toHaveValue("BK20271101-E2E1");
    await page.getByLabel(/Số điện thoại/).fill("0988776655");
    await page.getByRole("radio", { name: "5 sao" }).click();
    await page.getByLabel(/Cảm nhận của bạn/).fill("Váy đẹp, vừa người và rất thơm");
    await page.getByRole("button", { name: "Gửi đánh giá" }).click();
    await expect(page.getByText("Cảm ơn bạn đã đánh giá!")).toBeVisible();
  });

  test("áp dụng mã giảm giá ngay trong form đặt thuê", async ({ page }) => {
    await page.route(/\/api\/public\/coupons\/apply/, (route) =>
      route.fulfill(fulfillJson({ code: "WELCOME10", discountAmount: 30000, finalAmount: 0 }))
    );
    await page.goto("/vi/products/dam-maxi-voan-xoe-tieu-thu");
    await page.getByPlaceholder("Ví dụ: 0912 345 678").fill("0988776655");
    await page.getByLabel("Mã giảm giá", { exact: true }).fill("welcome10");
    await page.getByRole("button", { name: "Áp dụng", exact: true }).click();
    await expect(page.getByText(/Đã áp dụng WELCOME10/)).toBeVisible();
    await expect(page.getByText("-30.000đ")).toBeVisible();
  });

  test("trang combo, cẩm nang và lookbook vẫn mở được khi chưa có dữ liệu", async ({ page }) => {
    for (const [path, heading] of [
      ["/vi/combo", "Combo Thuê Đồ Trọn Gói"],
      ["/en/combo", "Rental Combos"],
      ["/vi/blog", "Cẩm Nang Phối Đồ & Chụp Ảnh"],
      ["/vi/lookbook", "Lookbook & Bộ Sưu Tập Nghệ Thuật"],
    ]) {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(heading);
    }
  });

  test("có robots, sitemap và canonical", async ({ page, request }) => {
    expect(await (await request.get("/robots.txt")).text()).toContain("sitemap.xml");
    expect(await (await request.get("/sitemap.xml")).text()).toContain("/vi/dat-lich-thu-do");
    await page.goto("/vi/faq");
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/vi\/faq$/);
  });
});
