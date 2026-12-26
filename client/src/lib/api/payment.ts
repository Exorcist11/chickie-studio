import { PaymentType, VietQr } from "@/types/payment";
import { apiPost, apiRequest } from "./http";

export function getVietQr(bookingCode: string, type: PaymentType): Promise<VietQr> {
  return apiRequest(
    `/api/public/bookings/${encodeURIComponent(bookingCode)}/vietqr?type=${type}`,
    { cache: "no-store" }
  );
}

export async function createVnpayUrl(
  bookingCode: string,
  paymentType: PaymentType
): Promise<string> {
  const { paymentUrl } = await apiPost<{ paymentUrl: string }>(
    "/api/public/payments/vnpay/create-url",
    { bookingCode, paymentType }
  );
  return paymentUrl;
}
