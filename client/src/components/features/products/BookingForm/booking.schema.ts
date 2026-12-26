import { z } from "zod";

export const VIETNAM_PHONE_REGEX = /^(0|\+84)[0-9]{9,10}$/;

export const createBookingSchema = (minStartDate: string, t: (key: string) => string) =>
  z
    .object({
      size: z.string().min(1, t("validation.size")),
      color: z.string(),
      rentalStartDate: z.string().min(1, t("validation.startDate")),
      rentalEndDate: z.string().min(1, t("validation.endDate")),
      fullName: z
        .string()
        .trim()
        .min(1, t("validation.nameRequired"))
        .min(2, t("validation.nameShort")),
      phone: z
        .string()
        .trim()
        .min(1, t("validation.phoneRequired"))
        .refine(
          (val) => VIETNAM_PHONE_REGEX.test(val.replace(/\s+/g, "")),
          t("validation.phoneInvalid")
        ),
      email: z
        .string()
        .trim()
        .min(1, t("validation.emailRequired"))
        .email(t("validation.emailInvalid")),
      deliveryMethod: z.enum(["PICKUP_STORE", "SHIP_TO_ADDRESS"] as const),
      address: z.string(),
      note: z.string(),
    })
    .superRefine((data, ctx) => {
      // 1. Kiểm tra ngày nhận đồ không ở quá khứ
      if (data.rentalStartDate && data.rentalStartDate < minStartDate) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["rentalStartDate"],
          message: t("validation.startPast"),
        });
      }

      // 2. Kiểm tra ngày trả đồ không trước ngày nhận đồ
      if (
        data.rentalStartDate &&
        data.rentalEndDate &&
        data.rentalEndDate < data.rentalStartDate
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["rentalEndDate"],
          message: t("validation.endBeforeStart"),
        });
      }

      // 3. Kiểm tra địa chỉ giao hàng khi chọn SHIP_TO_ADDRESS
      if (data.deliveryMethod === "SHIP_TO_ADDRESS") {
        const trimmedAddress = (data.address || "").trim();
        if (!trimmedAddress) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["address"],
            message: t("validation.addressRequired"),
          });
        } else if (trimmedAddress.length < 5) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["address"],
            message: t("validation.addressShort"),
          });
        }
      }
    });

export type BookingSchemaType = ReturnType<typeof createBookingSchema>;
export type BookingFormValues = z.infer<BookingSchemaType>;
