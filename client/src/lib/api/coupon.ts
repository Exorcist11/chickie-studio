import { apiPost } from "./http";

export interface AppliedCoupon {
  code: string;
  discountAmount: number;
  finalAmount: number;
}

export function applyCoupon(
  code: string,
  orderAmount: number,
  customerPhone: string
): Promise<AppliedCoupon> {
  return apiPost("/api/public/coupons/apply", { code, orderAmount, customerPhone });
}
