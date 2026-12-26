import { z } from "zod";
import { countRentalDays } from "@/lib/format";
import { VIETNAM_PHONE_REGEX } from "@/components/features/products/BookingForm/booking.schema";

const MIN_NAME_LENGTH = 2;
const MIN_ADDRESS_LENGTH = 5;

type Translate = (key: string, values?: Record<string, number>) => string;

export const createComboBookingSchema = (
  t: Translate,
  today: string,
  maxRentalDays: number
) =>
  z
    .object({
      /** Mỗi phần tử là biến thể đã chọn cho sản phẩm cùng vị trí trong combo */
      variantIds: z.array(z.string().min(1, t("variantRequired"))),
      rentalStartDate: z.string().min(1, t("dateRequired")),
      rentalEndDate: z.string().min(1, t("dateRequired")),
      customerName: z.string().trim().min(MIN_NAME_LENGTH, t("nameRequired")).max(100),
      customerPhone: z
        .string()
        .transform((value) => value.replace(/\s+/g, ""))
        .pipe(z.string().regex(VIETNAM_PHONE_REGEX, t("phoneInvalid"))),
      customerEmail: z.string().trim().email(t("emailInvalid")),
      deliveryMethod: z.enum(["PICKUP_STORE", "SHIP_TO_ADDRESS"]),
      deliveryAddress: z.string().trim().max(255),
      note: z.string().trim().max(500),
    })
    .superRefine((data, ctx) => {
      const addIssue = (path: string, message: string) =>
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: [path], message });
      if (data.rentalStartDate < today) addIssue("rentalStartDate", t("datePast"));
      if (data.rentalEndDate < data.rentalStartDate) {
        addIssue("rentalEndDate", t("dateOrder"));
      } else if (countRentalDays(data.rentalStartDate, data.rentalEndDate) > maxRentalDays) {
        addIssue("rentalEndDate", t("tooLong", { days: maxRentalDays }));
      }
      if (
        data.deliveryMethod === "SHIP_TO_ADDRESS" &&
        data.deliveryAddress.length < MIN_ADDRESS_LENGTH
      ) {
        addIssue("deliveryAddress", t("addressRequired"));
      }
    });

type ComboBookingSchema = ReturnType<typeof createComboBookingSchema>;
export type ComboBookingInput = z.input<ComboBookingSchema>;
export type ComboBookingValues = z.output<ComboBookingSchema>;
