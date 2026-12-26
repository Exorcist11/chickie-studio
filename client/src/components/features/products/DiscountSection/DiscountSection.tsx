"use client";

import * as React from "react";
import { TicketPercent } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button, ImageUploader, TextField } from "@/components/ui";
import { formatVnd } from "@/lib/format";
import type { DiscountState } from "../BookingForm/useDiscount";

export interface DiscountSectionProps {
  discount: DiscountState;
}

export const DiscountSection: React.FC<DiscountSectionProps> = ({ discount }) => {
  const t = useTranslations("discount");
  const { coupon, isStudent } = discount;

  const handleKeyDown = (event: React.KeyboardEvent) => {
    // Enter ở ô mã giảm giá chỉ áp dụng mã, không gửi cả đơn
    if (event.key !== "Enter") return;
    event.preventDefault();
    void discount.apply();
  };

  return (
    <div className="space-y-3 pt-4 border-t border-line/60">
      <p className="text-sm font-medium text-ink flex items-center gap-1.5">
        <TicketPercent className="w-4 h-4 text-burgundy" aria-hidden="true" />
        {t("title")}
      </p>

      {coupon && (
        <div className="flex items-center justify-between gap-3 rounded-xl bg-success/10 border border-success/30 px-3 py-2 text-sm text-success">
          <span>{t("applied", { code: coupon.code, amount: formatVnd(coupon.discountAmount) })}</span>
          <button type="button" onClick={discount.removeCoupon} className="text-xs font-semibold underline">
            {t("remove")}
          </button>
        </div>
      )}
      {!coupon && !isStudent && (
        <div className="flex items-start gap-2">
          <TextField
            aria-label={t("codeLabel")}
            placeholder={t("codePlaceholder")}
            value={discount.code}
            onChange={(event) => discount.setCode(event.target.value.toUpperCase())}
            onKeyDown={handleKeyDown}
            error={discount.couponError || undefined}
          />
          <Button type="button" variant="secondary" isLoading={discount.isApplying} onClick={discount.apply}>
            {t("apply")}
          </Button>
        </div>
      )}

      <label className="flex items-start gap-2.5 text-sm text-ink cursor-pointer">
        <input
          type="checkbox"
          className="w-4 h-4 mt-0.5 accent-burgundy shrink-0"
          checked={isStudent}
          onChange={(event) => discount.changeStudent(event.target.checked)}
        />
        <span>
          {t("student")}
          <span className="block text-xs text-ink-muted">{t("studentHint")}</span>
        </span>
      </label>
      {isStudent && (
        <ImageUploader
          label={t("studentCard")}
          hint={t("studentCardHint")}
          maxCount={1}
          fileList={discount.studentCard}
          onChange={discount.setStudentCard}
        />
      )}
    </div>
  );
};
