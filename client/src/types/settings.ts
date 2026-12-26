export interface ShopSettings {
  shopName: string;
  hotline: string;
  complaintHotline?: string;
  zaloPhone?: string;
  facebookUrl?: string;
  address: string;
  openHours: string;
  maxRentalDays: number;
  defaultDepositRatePercent: number;
  holdDurationMinutes: number;
  announcementText?: string;
  announcementLink?: string;
  bankTransferEnabled: boolean;
  vnpayEnabled: boolean;
}
