import { z } from "zod";
import { optionalEmail, optionalText, requiredText } from "../../utils/validators";

const intBetween = (min: number, max: number) =>
  z.number({ invalid_type_error: "validation.required" }).int("validation.integer").min(min, "validation.outOfRange").max(max, "validation.outOfRange");

export const settingsSchema = z
  .object({
    shopName: requiredText(150),
    hotline: requiredText(20),
    complaintHotline: optionalText(20),
    zaloPhone: optionalText(20),
    facebookUrl: optionalText(255).refine((url) => !url || /^https?:\/\//.test(url), "validation.url"),
    address: requiredText(255),
    openHours: requiredText(100),
    clothingBufferDays: intBetween(0, 7),
    cameraBufferDays: intBetween(0, 7),
    maxRentalDays: intBetween(1, 60),
    defaultDepositRatePercent: intBetween(10, 100),
    holdDurationMinutes: intBetween(10, 2880),
    bankBin: z.string().trim().regex(/^([0-9]{6})?$/, "validation.bankBin"),
    bankCode: optionalText(20),
    bankName: optionalText(100),
    bankAccountNumber: z.string().trim().regex(/^([0-9A-Za-z]{4,19})?$/, "validation.bankAccount"),
    bankAccountName: optionalText(100),
    mailSenderName: optionalText(100),
    mailSenderEmail: optionalEmail,
    announcementText: optionalText(255),
    announcementLink: optionalText(255).refine((url) => !url || /^(\/|https?:\/\/)/.test(url), "validation.url"),
  })
  .superRefine((settings, context) => {
    // Thiếu một trong ba thông tin thì không tạo được mã VietQR
    const bankFields = ["bankBin", "bankAccountNumber", "bankAccountName"] as const;
    const hasAny = bankFields.some((field) => settings[field]);
    bankFields
      .filter((field) => hasAny && !settings[field])
      .forEach((field) => context.addIssue({ code: z.ZodIssueCode.custom, path: [field], message: "validation.required" }));
  });
