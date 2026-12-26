import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Plus, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { productKeys } from "../../../hooks/queries/productKeys";
import { productService } from "../../../services/product.service";
import { formatCurrency } from "../../../utils/format";
import { SearchField } from "../../ui/TextField";

const RESULT_SIZE = 8;

export interface PickedProduct {
  id: number;
  name: string;
}

export interface ProductPickerProps {
  label: string;
  value: PickedProduct[];
  onChange: (products: PickedProduct[]) => void;
  maxCount: number;
  categoryId?: number;
  excludeId?: number;
  error?: string;
}

/** Tìm và chọn sản phẩm theo tên; dùng cho combo, phụ kiện, bài viết và điểm ghim lookbook. */
export const ProductPicker: React.FC<ProductPickerProps> = ({
  label,
  value,
  onChange,
  maxCount,
  categoryId,
  excludeId,
  error,
}) => {
  const { t } = useTranslation();
  const [search, setSearch] = useState("");
  const params = { search: search.trim() || undefined, categoryId, status: "ACTIVE" as const, size: RESULT_SIZE };
  const { data } = useQuery({
    queryKey: productKeys.list(params),
    queryFn: () => productService.getProducts(params),
  });

  const pickedIds = new Set(value.map((product) => product.id));
  const results = (data?.content ?? []).filter((product) => !pickedIds.has(product.id) && product.id !== excludeId);
  const isFull = value.length >= maxCount;

  return (
    <div className="space-y-2">
      <p className="text-sm font-medium text-ink">
        {label} ({value.length}/{maxCount})
      </p>
      {value.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {value.map((product) => (
            <li key={product.id} className="inline-flex items-center gap-1 rounded-full border border-line bg-warm-white px-3 py-1 text-xs text-ink">
              {product.name}
              <button
                type="button"
                aria-label={t("productPicker.remove", { name: product.name })}
                onClick={() => onChange(value.filter((item) => item.id !== product.id))}
              >
                <X className="h-3.5 w-3.5 text-danger" />
              </button>
            </li>
          ))}
        </ul>
      )}
      {!isFull && (
        <>
          <SearchField
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={t("productPicker.search")}
            aria-label={t("productPicker.search")}
          />
          <ul className="max-h-48 divide-y divide-line overflow-y-auto rounded-lg border border-line">
            {results.map((product) => (
              <li key={product.id}>
                <button
                  type="button"
                  onClick={() => onChange([...value, { id: product.id, name: product.name }])}
                  className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-sm hover:bg-warm-white"
                >
                  <span>{product.name}</span>
                  <span className="flex items-center gap-2 text-xs text-ink-muted">
                    {formatCurrency(product.rentalPrice)}
                    <Plus className="h-4 w-4" />
                  </span>
                </button>
              </li>
            ))}
            {results.length === 0 && <li className="px-3 py-2 text-sm text-ink-muted">{t("common.empty")}</li>}
          </ul>
        </>
      )}
      {error && (
        <p role="alert" className="text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  );
};
