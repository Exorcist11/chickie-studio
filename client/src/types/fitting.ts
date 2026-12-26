export interface FittingSlot {
  timeSlot: string;
  remaining: number;
  available: boolean;
}

export interface CreateFittingRequest {
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  appointmentDate: string;
  timeSlot: string;
  wishlistProductIds: number[];
  note?: string;
}

export interface FittingAppointment {
  id: number;
  appointmentCode: string;
  customerName: string;
  appointmentDate: string;
  timeSlot: string;
  roomNumber?: number;
  status: string;
  wishlist: { id: number; name: string }[];
}
