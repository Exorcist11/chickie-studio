import * as React from "react";
import { getRecommendedAccessories } from "@/lib/api/product";
import { estimateDeposit } from "@/lib/format";
import { Accessory } from "@/types/product";

interface UseAccessoriesInput {
  productId: number;
  startDate: string;
  endDate: string;
  rentalDays: number;
  depositRatePercent: number;
}

/** Phụ kiện thuê kèm theo ngày khách chọn; món hết hàng tự động bị bỏ chọn (CAT-007). */
export function useAccessories({
  productId,
  startDate,
  endDate,
  rentalDays,
  depositRatePercent,
}: UseAccessoriesInput) {
  const [accessories, setAccessories] = React.useState<Accessory[]>([]);
  const [chosenIds, setChosenIds] = React.useState<number[]>([]);

  React.useEffect(() => {
    if (!startDate || !endDate || endDate < startDate) return;
    let isActive = true;
    getRecommendedAccessories(productId, startDate, endDate)
      .then((data) => isActive && setAccessories(data ?? []))
      // Phụ kiện chỉ là gợi ý: không tải được thì khách vẫn đặt món chính bình thường
      .catch(() => isActive && setAccessories([]));
    return () => {
      isActive = false;
    };
  }, [productId, startDate, endDate]);

  const selected = accessories.filter(
    ({ id, available }) => chosenIds.includes(id) && available !== false
  );
  const toggle = (id: number) =>
    setChosenIds((ids) =>
      ids.includes(id) ? ids.filter((current) => current !== id) : [...ids, id]
    );

  const rentalFee = selected.reduce((sum, item) => sum + item.rentalPrice * rentalDays, 0);
  const deposit = selected.reduce(
    (sum, item) =>
      sum + estimateDeposit(item.depositPrice, item.rentalPrice * rentalDays, depositRatePercent),
    0
  );

  return { accessories, selectedIds: selected.map(({ id }) => id), toggle, rentalFee, deposit };
}
