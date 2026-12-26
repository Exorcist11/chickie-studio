import { ShopSettings } from "@/types/settings";
import { readPublicData } from "./http";

/** Dùng khi chưa đọc được cấu hình từ máy chủ; các cổng thanh toán luôn tắt để không hiển thị nhầm tài khoản. */
export const DEFAULT_SHOP_SETTINGS: ShopSettings = {
  shopName: "Chickie Studio",
  hotline: "0987654321",
  zaloPhone: "0987654321",
  facebookUrl: "",
  address: "Số 12 ngõ 80 Chùa Láng, Đống Đa, Hà Nội",
  openHours: "08:30 - 21:30",
  maxRentalDays: 7,
  defaultDepositRatePercent: 50,
  holdDurationMinutes: 120,
  announcementText: "",
  announcementLink: "",
  bankTransferEnabled: false,
  vnpayEnabled: false,
};

export async function getShopSettings(): Promise<ShopSettings> {
  const settings = await readPublicData<ShopSettings>(
    "/api/public/system-settings/general"
  );
  return settings ?? DEFAULT_SHOP_SETTINGS;
}
