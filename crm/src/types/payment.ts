export type TransactionType = "DEPOSIT" | "RENTAL_FEE" | "SURCHARGE" | "REFUND";
export type PaymentMethod = "CASH" | "BANK_TRANSFER" | "VNPAY" | "MOMO";
export type PaymentStatus = "SUCCESS" | "VOID";

export interface PaymentResponse {
  id: number;
  paymentCode: string;
  bookingId: number;
  bookingCode: string;
  transactionType: TransactionType;
  paymentMethod: PaymentMethod;
  amount: number;
  status: PaymentStatus;
  bankTransactionId?: string | null;
  note?: string | null;
  createdBy: string;
  voidedBy?: string | null;
  voidReason?: string | null;
  voidedAt?: string | null;
  createdAt: string;
}

export interface BookingPaymentSummaryResponse {
  bookingId: number;
  bookingCode: string;
  bookingStatus: string;
  totalRentalPrice: number;
  paidRentalPrice: number;
  remainingRentalPrice: number;
  isRentalPaidInFull: boolean;
  totalDepositPrice: number;
  paidDepositPrice: number;
  remainingDepositPrice: number;
  isDepositPaidInFull: boolean;
  totalPaidAmount: number;
  payments: PaymentResponse[];
}

export interface CollectPaymentInput {
  bookingId: number;
  transactionType: TransactionType;
  paymentMethod: PaymentMethod;
  amount: number;
  bankTransactionId?: string;
  note?: string;
}

export interface VoidPaymentInput {
  reason: string;
}

export interface DepositBalanceResponse {
  bookingId: number;
  bookingCode: string;
  bookingStatus: string;
  totalDepositCollected: number;
  totalPreviousRefunded: number;
  netAvailableRefund: number;
  totalDamages?: number;
  suggestedRefundAmount?: number;
  customerName: string;
  customerPhone?: string | null;
  customerEmail?: string | null;
}

export interface RefundPaymentInput {
  bookingId: number;
  refundAmount: number;
  deductionAmount?: number;
  deductionReason?: string;
  paymentMethod: PaymentMethod;
  bankName?: string;
  bankAccountNumber?: string;
  bankAccountHolder?: string;
  bankTransactionId?: string;
  note?: string;
}

export interface RefundPaymentResponse {
  paymentId: number;
  paymentCode: string;
  bookingId: number;
  bookingCode: string;
  transactionType: TransactionType;
  paymentMethod: PaymentMethod;
  amount: number;
  status: PaymentStatus;
  bookingStatus: string;
  refundedAt: string;
}
