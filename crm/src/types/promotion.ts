import { CategoryType } from "./category";
import { ProductVariant } from "./product";

export type DiscountType = "PERCENTAGE" | "FIXED_AMOUNT";

export type Coupon = {
  id: number;
  code: string;
  discountType: DiscountType;
  discountValue: number;
  maxDiscountAmount?: number | null;
  minOrderAmount?: number | null;
  usageLimit: number;
  usedCount: number;
  startDate: string;
  endDate: string;
  isActive: boolean;
};

export type CreateCouponInput = {
  code: string;
  discountType: DiscountType;
  discountValue: number;
  maxDiscountAmount?: number;
  minOrderAmount?: number;
  usageLimit: number;
  startDate: string;
  endDate: string;
};

export type ComboProduct = {
  id: number;
  name: string;
  slug: string;
  categoryType: CategoryType;
  rentalPrice: number;
  thumbnailUrl?: string | null;
  variants: ProductVariant[];
};

export type Combo = {
  id: number;
  name: string;
  slug: string;
  description?: string | null;
  imageUrl?: string | null;
  rentalPrice: number;
  depositPrice: number;
  originalPrice: number;
  savings: number;
  itemsCount: number;
  isActive: boolean;
  products: ComboProduct[];
};

export type ComboInput = {
  name: string;
  slug?: string;
  description?: string;
  imageUrl?: string;
  rentalPrice: number;
  depositPrice: number;
  productIds: number[];
  isActive: boolean;
};
