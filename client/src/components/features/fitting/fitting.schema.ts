import { z } from "zod";
import { VIETNAM_PHONE_REGEX } from "@/components/features/products/BookingForm/booking.schema";

const MIN_NAME_LENGTH = 2;

type Translate = (key: string) => string;

const phoneField = (message: string) =>
  z
    .string()
    .transform((value) => value.replace(/\s+/g, ""))
    .pipe(z.string().regex(VIETNAM_PHONE_REGEX, message));

export const createFittingSchema = (t: Translate) =>
  z.object({
    appointmentDate: z.string().min(1, t("dateRequired")),
    timeSlot: z.string().min(1, t("slotRequired")),
    customerName: z.string().trim().min(MIN_NAME_LENGTH, t("nameRequired")).max(100),
    customerPhone: phoneField(t("phoneInvalid")),
    customerEmail: z.union([z.literal(""), z.string().trim().email(t("emailInvalid"))]),
    note: z.string().trim().max(255),
  });

export const createCancelSchema = (t: Translate) =>
  z.object({
    appointmentCode: z.string().trim().min(1, t("codeRequired")),
    phone: phoneField(t("phoneInvalid")),
  });

export type FittingInput = z.input<ReturnType<typeof createFittingSchema>>;
export type FittingValues = z.output<ReturnType<typeof createFittingSchema>>;
export type CancelInput = z.input<ReturnType<typeof createCancelSchema>>;
export type CancelValues = z.output<ReturnType<typeof createCancelSchema>>;
