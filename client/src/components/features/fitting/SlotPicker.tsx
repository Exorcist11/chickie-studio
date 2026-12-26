"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { Spinner } from "@/components/ui";
import { getFittingSlots } from "@/lib/api/fitting";
import { getApiErrorMessage } from "@/lib/api/http";
import { cn } from "@/lib/cn";
import { FittingSlot } from "@/types/fitting";

export interface SlotPickerProps {
  date: string;
  value: string;
  onChange: (slot: string) => void;
  error?: string;
  /** Đổi giá trị để tải lại, ví dụ sau khi khung giờ vừa bị khách khác đặt */
  refreshKey?: number;
}

export const SlotPicker: React.FC<SlotPickerProps> = ({
  date,
  value,
  onChange,
  error,
  refreshKey = 0,
}) => {
  const t = useTranslations("fitting");
  const [slots, setSlots] = React.useState<FittingSlot[] | null>(null);
  const [loadError, setLoadError] = React.useState("");

  React.useEffect(() => {
    if (!date) return;
    let isActive = true;
    setSlots(null);
    setLoadError("");
    getFittingSlots(date)
      .then((data) => isActive && setSlots(data))
      .catch((err: unknown) => {
        if (isActive) setLoadError(getApiErrorMessage(err, t("slotsError")));
      });
    return () => {
      isActive = false;
    };
  }, [date, refreshKey, t]);

  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-medium text-ink mb-2">{t("slot")}</legend>
      {!slots && !loadError && <Spinner size="sm" />}
      {slots && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2" role="radiogroup" aria-label={t("slot")}>
          {slots.map(({ timeSlot, available, remaining }) => (
            <button
              key={timeSlot}
              type="button"
              role="radio"
              aria-checked={value === timeSlot}
              disabled={!available}
              onClick={() => onChange(timeSlot)}
              className={cn(
                "min-h-[44px] px-2 py-1.5 rounded-xl border text-sm transition-colors",
                "disabled:opacity-40 disabled:cursor-not-allowed",
                value === timeSlot
                  ? "border-burgundy bg-burgundy text-warm-white"
                  : "border-line bg-white text-ink hover:border-burgundy/40"
              )}
            >
              <span className="block font-medium">{timeSlot}</span>
              <span className="block text-xs opacity-80">
                {available ? t("remaining", { count: remaining }) : t("full")}
              </span>
            </button>
          ))}
        </div>
      )}
      {(loadError || error) && (
        <p role="alert" className="text-xs font-medium text-danger">{loadError || error}</p>
      )}
    </fieldset>
  );
};
