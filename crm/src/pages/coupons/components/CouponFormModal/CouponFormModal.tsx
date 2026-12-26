import React from "react";
import { useTranslation } from "react-i18next";
import { z } from "zod";
import { FormModal } from "../../../../components/common/FormModal";
import { CurrencyField } from "../../../../components/ui/CurrencyField";
import { Select } from "../../../../components/ui/Select";
import { TextField } from "../../../../components/ui/TextField";
import { promotionKeys } from "../../../../hooks/queries/promotionKeys";
import { useApiMutation } from "../../../../hooks/useApiMutation";
import { useZodForm } from "../../../../hooks/useZodForm";
import { promotionService } from "../../../../services/promotion.service";
import { CreateCouponInput, DiscountType } from "../../../../types/promotion";
import { addDays, toIsoDate } from "../../../../utils/format";
import { positiveMoney } from "../../../../utils/validators";

const MAX_PERCENT = 100;
const DEFAULT_VALID_DAYS = 30;

const couponSchema = z
  .object({
    code: z.string().trim().regex(/^[A-Za-z0-9_-]{3,50}$/, "validation.couponCode"),
    discountType: z.enum(["PERCENTAGE", "FIXED_AMOUNT"]),
    discountValue: positiveMoney,
    maxDiscountAmount: z.number().nonnegative("validation.nonNegative"),
    minOrderAmount: z.number().nonnegative("validation.nonNegative"),
    usageLimit: z.number().int("validation.integer").min(1, "validation.positive"),
    startDate: z.string().min(1, "validation.required"),
    endDate: z.string().min(1, "validation.required"),
  })
  .refine((coupon) => coupon.discountType !== "PERCENTAGE" || coupon.discountValue <= MAX_PERCENT, {
    path: ["discountValue"],
    message: "validation.percent",
  })
  .refine((coupon) => coupon.endDate > coupon.startDate, { path: ["endDate"], message: "validation.endAfterStart" });

export const CouponFormModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const { t } = useTranslation();
  const form = useZodForm(couponSchema, {
    code: "",
    discountType: "PERCENTAGE" as DiscountType,
    discountValue: 10,
    maxDiscountAmount: 0,
    minOrderAmount: 0,
    usageLimit: 100,
    startDate: `${toIsoDate(new Date())}T00:00`,
    endDate: `${toIsoDate(addDays(new Date(), DEFAULT_VALID_DAYS))}T23:59`,
  });
  const isPercentage = form.values.discountType === "PERCENTAGE";
  const mutation = useApiMutation({
    mutationFn: (data: CreateCouponInput) => promotionService.createCoupon(data),
    successMessage: t("coupons.createSuccess"),
    invalidateKeys: [promotionKeys.coupons()],
    onSuccess: onClose,
  });

  const handleSubmit = () => {
    const data = form.validate();
    if (!data) return;
    mutation.mutate({
      ...data,
      code: data.code.toUpperCase(),
      maxDiscountAmount: isPercentage && data.maxDiscountAmount > 0 ? data.maxDiscountAmount : undefined,
    });
  };

  return (
    <FormModal title={t("coupons.create")} onClose={onClose} onSubmit={handleSubmit} isSubmitting={mutation.isPending}>
      <TextField label={t("coupons.code")} value={form.values.code} onChange={(e) => form.setValue("code", e.target.value)} error={form.errorOf("code")} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Select
          label={t("coupons.discountType")}
          value={form.values.discountType}
          onChange={(e) => form.setValue("discountType", e.target.value as DiscountType)}
          options={[
            { value: "PERCENTAGE", label: t("coupons.percentage") },
            { value: "FIXED_AMOUNT", label: t("coupons.fixedAmount") },
          ]}
        />
        {isPercentage ? (
          <TextField type="number" min={1} max={MAX_PERCENT} label={t("coupons.discountPercent")} value={form.values.discountValue} onChange={(e) => form.setValue("discountValue", Number(e.target.value))} error={form.errorOf("discountValue")} />
        ) : (
          <CurrencyField label={t("coupons.discountAmount")} value={form.values.discountValue} onChange={(value) => form.setValue("discountValue", value)} error={form.errorOf("discountValue")} />
        )}
        {isPercentage && (
          <CurrencyField label={t("coupons.maxDiscountAmount")} hint={t("coupons.zeroMeansNone")} value={form.values.maxDiscountAmount} onChange={(value) => form.setValue("maxDiscountAmount", value)} error={form.errorOf("maxDiscountAmount")} />
        )}
        <CurrencyField label={t("coupons.minOrderAmount")} value={form.values.minOrderAmount} onChange={(value) => form.setValue("minOrderAmount", value)} error={form.errorOf("minOrderAmount")} />
        <TextField type="number" min={1} label={t("coupons.usageLimit")} value={form.values.usageLimit} onChange={(e) => form.setValue("usageLimit", Number(e.target.value))} error={form.errorOf("usageLimit")} />
        <TextField type="datetime-local" label={t("coupons.startDate")} value={form.values.startDate} onChange={(e) => form.setValue("startDate", e.target.value)} error={form.errorOf("startDate")} />
        <TextField type="datetime-local" label={t("coupons.endDate")} value={form.values.endDate} onChange={(e) => form.setValue("endDate", e.target.value)} error={form.errorOf("endDate")} />
      </div>
    </FormModal>
  );
};
