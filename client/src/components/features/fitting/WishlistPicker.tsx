"use client";

import * as React from "react";
import { X } from "lucide-react";
import { useTranslations } from "next-intl";
import { Select } from "@/components/ui";
import { ProductListItem } from "@/types/product";

export const MAX_WISHLIST_ITEMS = 5;

export interface WishlistPickerProps {
  products: ProductListItem[];
  selectedIds: number[];
  onChange: (ids: number[]) => void;
}

export const WishlistPicker: React.FC<WishlistPickerProps> = ({
  products,
  selectedIds,
  onChange,
}) => {
  const t = useTranslations("fitting");
  const selected = products.filter(({ id }) => selectedIds.includes(id));
  const options = [
    { value: "", label: t("wishlistPlaceholder") },
    ...products
      .filter(({ id }) => !selectedIds.includes(id))
      .map(({ id, name }) => ({ value: id, label: name })),
  ];

  return (
    <div className="space-y-2">
      <Select
        label={t("wishlist", { max: MAX_WISHLIST_ITEMS })}
        options={options}
        value=""
        disabled={selectedIds.length >= MAX_WISHLIST_ITEMS}
        onChange={(event) => {
          if (event.target.value) onChange([...selectedIds, Number(event.target.value)]);
        }}
      />
      <ul className="flex flex-wrap gap-2">
        {selected.map(({ id, name }) => (
          <li key={id} className="inline-flex items-center gap-1.5 pl-3 pr-1.5 py-1 rounded-full bg-ivory border border-line text-xs text-ink">
            {name}
            <button
              type="button"
              aria-label={t("removeWishlist", { name })}
              onClick={() => onChange(selectedIds.filter((current) => current !== id))}
              className="p-1 rounded-full hover:bg-line/60"
            >
              <X className="w-3 h-3" aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
};
