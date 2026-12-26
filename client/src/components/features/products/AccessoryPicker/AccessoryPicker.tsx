"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { RemoteImage } from "@/components/common/RemoteImage";
import { cn } from "@/lib/cn";
import { formatVnd } from "@/lib/format";
import { Accessory } from "@/types/product";

export interface AccessoryPickerProps {
  accessories: Accessory[];
  selectedIds: number[];
  onToggle: (id: number) => void;
}

export const AccessoryPicker: React.FC<AccessoryPickerProps> = ({
  accessories,
  selectedIds,
  onToggle,
}) => {
  const t = useTranslations("accessories");
  if (accessories.length === 0) return null;

  return (
    <fieldset className="space-y-2.5 pt-4 border-t border-line/60">
      <legend className="float-left w-full text-sm font-medium text-ink mb-2.5">{t("title")}</legend>
      <ul className="clear-both grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {accessories.map((item) => {
          const isUnavailable = item.available === false;
          const isSelected = selectedIds.includes(item.id);
          return (
            <li key={item.id}>
              <label
                className={cn(
                  "flex items-center gap-3 p-2.5 rounded-xl border bg-white transition-colors",
                  isSelected ? "border-burgundy ring-1 ring-burgundy" : "border-line",
                  isUnavailable ? "opacity-60 cursor-not-allowed" : "cursor-pointer hover:border-burgundy/40"
                )}
              >
                <input
                  type="checkbox"
                  className="w-4 h-4 accent-burgundy shrink-0"
                  checked={isSelected}
                  disabled={isUnavailable}
                  onChange={() => onToggle(item.id)}
                />
                <RemoteImage
                  src={item.thumbnailUrl}
                  alt=""
                  width={48}
                  height={48}
                  className="w-12 h-12 rounded-lg object-cover shrink-0"
                />
                <span className="min-w-0 text-xs">
                  <span className="block font-medium text-ink line-clamp-2">{item.name}</span>
                  <span className="text-ink-muted">
                    {isUnavailable ? t("unavailable") : t("price", { price: formatVnd(item.rentalPrice) })}
                  </span>
                </span>
              </label>
            </li>
          );
        })}
      </ul>
    </fieldset>
  );
};
