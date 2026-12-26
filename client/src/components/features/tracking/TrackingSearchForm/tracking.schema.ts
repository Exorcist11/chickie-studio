import { z } from "zod";

export const VIETNAM_PHONE_REGEX = /^(0|\+84)[0-9]{9,10}$/;

export const createTrackingSearchSchema = (t: (key: string) => string) => z.object({
  bookingCode: z
    .string()
    .trim()
    .min(1, t("codeRequired"))
    .min(5, t("codeShort")),
  phone: z
    .string()
    .trim()
    .min(1, t("phoneRequired"))
    .refine(
      (val) => VIETNAM_PHONE_REGEX.test(val.replace(/\s+/g, "")),
      t("phoneInvalid")
    ),
});

export type TrackingSearchFormValues = z.infer<ReturnType<typeof createTrackingSearchSchema>>;
