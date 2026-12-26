export type LaundryTaskType = "LAUNDRY_IN_HOUSE" | "LAUNDRY_OUTSOURCE" | "REPAIR_IN_HOUSE" | "REPAIR_OUTSOURCE";

export type LaundryTask = {
  id: number;
  itemId: number;
  barcode: string;
  productName: string;
  variantName: string;
  taskType: LaundryTaskType;
  vendorName?: string | null;
  issueDescription?: string | null;
  sentDate?: string | null;
  expectedReadyDate?: string | null;
  cost: number;
  status: "IN_PROGRESS" | "COMPLETED" | "UNREPAIRABLE";
  nextBooking?: {
    bookingCode: string;
    rentalStartDate: string;
    hoursUntilStart: number;
    isUrgent: boolean;
  } | null;
};

export type LaundrySummary = {
  inLaundry: number;
  inMaintenance: number;
  urgent: number;
  completedThisWeek: number;
};

export type LaundryQueryParams = {
  taskType?: "LAUNDRY" | "REPAIR";
  urgent?: boolean;
};

export type SendVendorInput = {
  logId: number;
  vendorName: string;
  expectedReadyDate?: string;
  cost?: number;
  issueDescription?: string;
};

export type UpdateLaundryTaskInput = {
  cost: number;
  expectedReadyDate: string;
  issueDescription?: string;
};
