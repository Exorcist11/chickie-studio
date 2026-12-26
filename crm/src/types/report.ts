import { BookingStatus } from "./booking";

export type DashboardSummary = {
  todayDate: string;
  todayDeliverCount: number;
  todayReturnCount: number;
  overdueCount: number;
  expiringHoldCount: number;
  totalActiveRentals: number;
};

export type ActionQueueType = "DELIVER_TODAY" | "RETURN_TODAY" | "OVERDUE" | "EXPIRING_HOLD";

export type ActionQueueItem = {
  bookingId: number;
  bookingCode: string;
  customerName: string;
  customerPhone: string;
  status: BookingStatus;
  deliveryMethod: string;
  rentalStartDate: string;
  rentalEndDate: string;
  holdExpiresAt?: string | null;
  items: { bookingItemId: number; productName: string; variantName: string; barcode: string }[];
  totalRentalPrice: number;
  totalDepositPrice: number;
  isRentalPaid: boolean;
};

export type DateRange = { startDate: string; endDate: string };

export type RevenueSummary = DateRange & {
  totalNetRevenue: number;
  totalRentalIncome: number;
  totalSurchargeIncome: number;
  totalDepositCollected: number;
  totalDepositRefunded: number;
  holdingDepositBalance: number;
  grossCashIn: number;
  cashTotal: number;
  bankTransferTotal: number;
  onlineTotal: number;
  totalOrdersCompleted: number;
};

export type RevenuePoint = {
  label: string;
  rentalIncome: number;
  surchargeIncome: number;
  depositCollected: number;
  depositRefunded: number;
  completedOrders: number;
};

export type TopProduct = {
  productId: number;
  productName: string;
  categoryName: string;
  thumbnailUrl?: string | null;
  rentalCount: number;
  revenue: number;
  utilizationPercent: number;
};

export type CategoryUtilization = {
  categoryId: number;
  categoryName: string;
  itemCount: number;
  rentedDays: number;
  availableDays: number;
  utilizationPercent: number;
};

export type DeadStock = {
  productId: number;
  productName: string;
  categoryName: string;
  thumbnailUrl?: string | null;
  rentalPrice: number;
  itemCount: number;
  lastRentedDate?: string | null;
  idleDays: number;
};
