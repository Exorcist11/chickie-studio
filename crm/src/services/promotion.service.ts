import { apiClient } from "./apiClient";
import { Combo, ComboInput, Coupon, CreateCouponInput } from "../types/promotion";

const COUPON_URL = "/api/admin/coupons";
const COMBO_URL = "/api/admin/combos";

export const promotionService = {
  async getCoupons(): Promise<Coupon[]> {
    const res = await apiClient.get<Coupon[]>(COUPON_URL);
    return res.data;
  },

  async createCoupon(data: CreateCouponInput): Promise<Coupon> {
    const res = await apiClient.post<Coupon>(COUPON_URL, data);
    return res.data;
  },

  async updateCouponStatus(id: number, isActive: boolean): Promise<Coupon> {
    const res = await apiClient.patch<Coupon>(`${COUPON_URL}/${id}/status`, { isActive });
    return res.data;
  },

  async getCombos(): Promise<Combo[]> {
    const res = await apiClient.get<Combo[]>(COMBO_URL);
    return res.data;
  },

  async createCombo(data: ComboInput): Promise<Combo> {
    const res = await apiClient.post<Combo>(COMBO_URL, data);
    return res.data;
  },

  async updateCombo(id: number, data: ComboInput): Promise<Combo> {
    const res = await apiClient.put<Combo>(`${COMBO_URL}/${id}`, data);
    return res.data;
  },

  async deleteCombo(id: number): Promise<void> {
    await apiClient.delete<void>(`${COMBO_URL}/${id}`);
  },
};
