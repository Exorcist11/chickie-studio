import { BookingStatus } from "./booking";

export type CustomerSummary = {
  id: number;
  fullName: string;
  phone: string;
  email?: string | null;
  totalOrders: number;
  totalSpent: number;
  isBlacklisted: boolean;
  blacklistReason?: string | null;
  createdAt: string;
};

export type CustomerOrder = {
  bookingId: number;
  bookingCode: string;
  rentalStartDate: string;
  rentalEndDate: string;
  productNames: string[];
  status: BookingStatus;
  totalRentalPrice: number;
};

export type CustomerDetail = CustomerSummary & {
  address?: string | null;
  note?: string | null;
  blacklistedAt?: string | null;
  blacklistedBy?: string | null;
  orders: CustomerOrder[];
};

export type CustomerNote = {
  id: number;
  customerId: number;
  content: string;
  createdBy: string;
  createdAt: string;
};

export type UpdateCustomerInput = {
  fullName: string;
  phone: string;
  email?: string;
  address?: string;
  note?: string;
};

export type CustomerQueryParams = {
  search?: string;
  blacklisted?: boolean;
  page?: number;
  size?: number;
};
