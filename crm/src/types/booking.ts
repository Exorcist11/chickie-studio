import { OrderStatus } from "../components/common/StatusBadge";

export type BookingStatus = OrderStatus;

export type BookingDeliveryMethod = "PICKUP_STORE" | "SHIP_TO_ADDRESS";

export interface BookingItemResponse {
  id: number;
  productItemId?: number | null;
  productItemCode?: string | null;
  variantId?: number | null;
  productName?: string;
  variantSize?: string | null;
  variantColor?: string | null;
  rentalStartDate: string;
  rentalEndDate: string;
  rentalPrice: number;
  depositPrice: number;
  productId?: number | null;
  memberName?: string | null;
  memberPhone?: string | null;
}

export interface BookingStatusHistoryResponse {
  id: number;
  fromStatus?: BookingStatus | null;
  toStatus: BookingStatus;
  changedBy?: string | null;
  note?: string | null;
  createdAt: string;
}

export interface BookingResponse extends Record<string, unknown> {
  id: number;
  bookingCode: string;
  customerName: string;
  customerPhone: string;
  deliveryMethod: BookingDeliveryMethod | string;
  deliveryAddress?: string | null;
  rentalStartDate: string;
  rentalEndDate: string;
  durationDays: number;
  status: BookingStatus;
  totalRentalPrice: number;
  totalDepositPrice: number;
  totalAmount: number;
  note?: string | null;
  holdExpiresAt?: string | null;
  extensionCount?: number;
  createdAt: string;
  items: BookingItemResponse[];
  statusHistories?: BookingStatusHistoryResponse[];
  customerEmail?: string | null;
  discountAmount?: number;
  couponCode?: string | null;
  isStudentDiscount?: boolean;
  studentCardImageUrl?: string | null;
  comboName?: string | null;
  isGroupOrder?: boolean;
  groupName?: string | null;
  isBlacklisted?: boolean;
  blacklistReason?: string | null;
}

export interface UpdateBookingStatusInput {
  status: BookingStatus;
  note?: string;
}

export interface ExtendHoldInput {
  additionalMinutes: number;
  reason: string;
}

export interface BookingQueryParams {
  status?: BookingStatus;
  search?: string;
  startDate?: string;
  endDate?: string;
  todayDeliver?: boolean;
  todayReturn?: boolean;
  overdue?: boolean;
  page?: number;
  size?: number;
  sort?: string;
}

export type BulkVariantOption = { variantId: number; size: string; color: string; remaining: number };

export type BulkPreviewRow = {
  rowNumber: number;
  memberName?: string | null;
  memberPhone?: string | null;
  productId?: number | null;
  productName?: string | null;
  variantId?: number | null;
  size?: string | null;
  color?: string | null;
  available: boolean;
  error?: string | null;
  options: BulkVariantOption[];
};

export type BulkPreview = {
  rows: BulkPreviewRow[];
  totalMembers: number;
  availableMembers: number;
  discountPercent: number;
  grossRental: number;
  discountAmount: number;
  totalRental: number;
  totalDeposit: number;
  canCreate: boolean;
};

export type BulkMemberInput = { memberName: string; memberPhone?: string; variantId: number };

export type BulkCheckInput = {
  rentalStartDate: string;
  rentalEndDate: string;
  members: BulkMemberInput[];
};

export type BulkCreateInput = BulkCheckInput & {
  groupName: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  note?: string;
};

export type HandoverType = "DELIVERY" | "RETURN";

export type Handover = {
  id: number;
  type: HandoverType;
  evidenceImages: string[];
  customerSignatureUrl?: string | null;
  staffNote?: string | null;
  customerConfirmedAt?: string | null;
  createdBy?: string;
  createdAt: string;
};

export type HandoverInput = {
  evidenceImages: string[];
  signatureDataUrl?: string;
  staffNote?: string;
};

export type VietQr = {
  bookingCode: string;
  paymentType: "DEPOSIT" | "RENTAL_FEE";
  bankName: string;
  accountNumber: string;
  accountName: string;
  amount: number;
  memo: string;
  qrImageUrl: string;
};

export type EmailTemplateType =
  | "BOOKING_CONFIRMATION"
  | "DEPOSIT_RECEIVED"
  | "PICKUP_REMINDER"
  | "RETURN_REMINDER"
  | "RETURN_COMPLETED"
  | "BOOKING_EXPIRED"
  | "FITTING_CONFIRMATION"
  | "DEPOSIT_REFUNDED"
  | "DAMAGE_ASSESSMENT"
  | "HANDOVER_DOCUMENT";

export type NotificationLog = {
  id: number;
  recipientEmail: string;
  templateType: EmailTemplateType;
  subject: string;
  status: "SENT" | "FAILED";
  errorMessage?: string | null;
  sentAt?: string | null;
  createdAt: string;
};
