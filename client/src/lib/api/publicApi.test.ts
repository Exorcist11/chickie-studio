import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createComboBooking, getCombo, getCombos } from "./combo";
import { createReview, getLookbook, getLookbooks, getPost, getPosts, getProductReviews } from "./content";
import { applyCoupon } from "./coupon";
import { cancelFitting, createFitting, getFittingSlots } from "./fitting";
import { ApiError, getApiErrorMessage } from "./http";
import { createVnpayUrl, getVietQr } from "./payment";
import { getRecommendedAccessories } from "./product";
import { DEFAULT_SHOP_SETTINGS, getShopSettings } from "./settings";
import { uploadImage } from "./upload";

const respond = (data: unknown, ok = true, status = 200) =>
  ({ ok, status, json: async () => ({ data, message: ok ? "OK" : "Lỗi nghiệp vụ" }) }) as Response;

describe("API công khai của website", () => {
  let fetchMock: ReturnType<typeof vi.fn>;
  beforeEach(() => {
    fetchMock = vi.fn().mockResolvedValue(respond({ url: "/u.jpg", paymentUrl: "https://pay" }));
    vi.stubGlobal("fetch", fetchMock);
  });
  afterEach(() => vi.unstubAllGlobals());

  it.each<[string, () => Promise<unknown>, string]>([
    ["mã giảm giá", () => applyCoupon("A", 1, "0912345678"), "/coupons/apply"],
    ["đặt combo", () => createComboBooking({} as never), "/bookings/combo"],
    ["khung giờ", () => getFittingSlots("2026-11-20"), "/fitting-appointments/available-slots?date=2026-11-20"],
    ["đặt lịch", () => createFitting({} as never), "/fitting-appointments"],
    ["hủy lịch", () => cancelFitting("F", "0912345678"), "/fitting-appointments/cancel"],
    ["VietQR", () => getVietQr("B K", "DEPOSIT"), "/bookings/B%20K/vietqr?type=DEPOSIT"],
    ["VNPay", () => createVnpayUrl("BK", "DEPOSIT"), "/payments/vnpay/create-url"],
    ["đánh giá", () => createReview({} as never), "/reviews"],
    ["tải ảnh", () => uploadImage(new File([], "a.jpg")), "/uploads/images"],
    ["phụ kiện", () => getRecommendedAccessories(1, "2026-11-20", "2026-11-21"), "/recommended-accessories"],
  ])("gọi đúng địa chỉ: %s", async (_name, call, path) => {
    await call();
    expect(String(fetchMock.mock.calls[0][0])).toContain(path);
  });

  it("trang công khai vẫn hiển thị khi máy chủ lỗi", async () => {
    fetchMock.mockRejectedValue(new TypeError("offline"));
    expect(await getCombos()).toEqual([]);
    expect(await getCombo("x")).toBeNull();
    expect(await getLookbooks()).toEqual([]);
    expect(await getLookbook("x")).toBeNull();
    expect(await getPost("x")).toBeNull();
    expect((await getPosts()).content).toEqual([]);
    expect((await getProductReviews(1)).totalReviews).toBe(0);
    expect(await getShopSettings()).toEqual(DEFAULT_SHOP_SETTINGS);
  });

  it("giữ thông báo của máy chủ, dùng câu dự phòng khi mất kết nối", async () => {
    fetchMock.mockResolvedValueOnce(respond(null, false, 409));
    const error = await applyCoupon("A", 1, "0912345678").catch((err: unknown) => err);
    expect(getApiErrorMessage(error, "dự phòng")).toBe("Lỗi nghiệp vụ");
    expect(getApiErrorMessage(new ApiError("", 0), "dự phòng")).toBe("dự phòng");
    fetchMock.mockResolvedValueOnce({ ok: false, status: 502, json: async () => { throw new Error("html"); } });
    await expect(applyCoupon("A", 1, "0912345678")).rejects.toMatchObject({ status: 502, message: "" });
  });
});
