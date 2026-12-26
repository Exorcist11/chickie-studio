export type PaymentType = "DEPOSIT" | "RENTAL_FEE";

export interface VietQr {
  bookingCode: string;
  paymentType: PaymentType;
  bankName: string;
  accountNumber: string;
  accountName: string;
  amount: number;
  memo: string;
  qrImageUrl: string;
}
