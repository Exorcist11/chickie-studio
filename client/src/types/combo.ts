import { BookingDeliveryMethod } from "./booking";
import { ProductVariant } from "./product";

export interface ComboProduct {
  id: number;
  name: string;
  slug: string;
  categoryType: string;
  rentalPrice: number;
  thumbnailUrl?: string;
  variants: ProductVariant[];
}

export interface Combo {
  id: number;
  name: string;
  slug: string;
  description?: string;
  imageUrl?: string;
  rentalPrice: number;
  depositPrice: number;
  originalPrice: number;
  savings: number;
  itemsCount: number;
  isActive: boolean;
  products: ComboProduct[];
}

export interface CreateComboBookingRequest {
  comboId: number;
  variantIds: number[];
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  deliveryMethod: BookingDeliveryMethod;
  deliveryAddress?: string;
  rentalStartDate: string;
  rentalEndDate: string;
  note?: string;
}
