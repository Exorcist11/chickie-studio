export type FittingStatus = "CONFIRMED" | "ARRIVED" | "COMPLETED" | "CANCELLED";

export type FittingAppointment = {
  id: number;
  appointmentCode: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string | null;
  appointmentDate: string;
  timeSlot: string;
  roomNumber: number;
  status: FittingStatus;
  note?: string | null;
  wishlist: { id: number; name: string }[];
};
