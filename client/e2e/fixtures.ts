import type { Page } from "@playwright/test";

const json = (data: unknown) => ({
  status: 200,
  contentType: "application/json",
  headers: { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*" },
  body: JSON.stringify({ code: 200, message: "SUCCESS", data }),
});

const buildBooking = (bookingCode: string, request: Record<string, unknown> = {}) => ({
  id: 1,
  bookingCode,
  customerName: "Nguyễn Hải Yến",
  customerPhone: "0987654321",
  deliveryMethod: "PICKUP_STORE",
  rentalStartDate: "2027-11-01",
  rentalEndDate: "2027-11-03",
  durationDays: 3,
  status: "PENDING",
  totalRentalPrice: 600000,
  totalDepositPrice: 1000000,
  totalAmount: 1600000,
  createdAt: "2026-10-25T08:00:00",
  items: [
    {
      id: 10,
      productId: 1,
      variantId: 100,
      productName: "Váy Lụa Trắng Cổ Yếm",
      variantSize: "S",
      rentalStartDate: "2027-11-01",
      rentalEndDate: "2027-11-03",
      rentalPrice: 600000,
      depositPrice: 1000000,
    },
  ],
  ...request,
});

/** Giả lập máy chủ cho các bước đặt thuê và thanh toán chạy trên trình duyệt. */
export async function mockBookingApi(page: Page) {
  await page.route(/\/api\/public\/bookings$/, (route) =>
    route.fulfill(
      json(buildBooking("BK20271101-E2E1", route.request().postDataJSON() ?? {}))
    )
  );
  await page.route(/\/api\/public\/bookings\/BK[\w-]+$/, (route) =>
    route.fulfill(json(buildBooking(route.request().url().split("/").pop() as string)))
  );
  await page.route(/\/api\/public\/bookings\/BK[\w-]+\/vietqr/, (route) =>
    route.fulfill(
      json({
        bookingCode: "BK20271101-E2E1",
        paymentType: "DEPOSIT",
        bankName: "Ngân hàng Thử Nghiệm",
        accountNumber: "0000111122",
        accountName: "CHICKIE TEST",
        amount: 1000000,
        memo: "CHICKIE BK20271101-E2E1 4321",
        qrImageUrl: "https://img.vietqr.io/image/test.png",
      })
    )
  );
}

export const fulfillJson = json;
