export type DamageType =
  | "LATE_RETURN"
  | "STAIN_HEAVY"
  | "TORN_SEAM"
  | "LOST_ACCESSORY"
  | "MAJOR_DAMAGE"
  | "HARDWARE_DAMAGE";

export type DamageStatus = "ACTIVE" | "VOID" | "DISPUTED";

export interface DamageResponse {
  id: number;
  damageCode: string;
  bookingId: number;
  bookingCode: string;
  bookingItemId?: number | null;
  itemCode?: string | null;
  productName?: string | null;
  variantSize?: string | null;
  variantColor?: string | null;
  damageType: DamageType;
  feeAmount: number;
  description?: string | null;
  evidenceImageUrl?: string | null;
  status: DamageStatus;
  voidReason?: string | null;
  voidedBy?: string | null;
  voidedAt?: string | null;
  createdBy: string;
  createdAt: string;
  updatedAt?: string | null;
}

export interface AssessDamageRequest {
  bookingId: number;
  bookingItemId?: number | null;
  damageType: DamageType;
  feeAmount: number;
  description?: string | null;
  evidenceImageUrl?: string | null;
}

export interface VoidDamageRequest {
  reason: string;
}

export interface LateFeeCalculationResponse {
  bookingId: number;
  bookingCode: string;
  rentalStartDate: string;
  rentalEndDate: string;
  actualReturnTime?: string | null;
  daysLate: number;
  dailyRentalRate: number;
  suggestedLateFee: number;
  eligibleForGracePeriod: boolean;
  explanation: string;
}

export interface DamageSummaryResponse {
  bookingId: number;
  bookingCode: string;
  totalActiveDamages: number;
  totalDamagesCount: number;
  damages: DamageResponse[];
}
