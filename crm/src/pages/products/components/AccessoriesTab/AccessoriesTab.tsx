import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { ErrorState } from "../../../../components/common/ErrorState";
import { PickedProduct, ProductPicker } from "../../../../components/common/ProductPicker";
import { Button } from "../../../../components/ui/Button";
import { Spinner } from "../../../../components/ui/Spinner";
import { productKeys } from "../../../../hooks/queries/productKeys";
import { useApiMutation } from "../../../../hooks/useApiMutation";
import { productService } from "../../../../services/product.service";

const MAX_ACCESSORIES = 10;

/** Phụ kiện gợi ý thuê kèm hiển thị trên trang sản phẩm (CAT-009). */
export const AccessoriesTab: React.FC<{ productId: number }> = ({ productId }) => {
  const { t } = useTranslation();
  const [draft, setDraft] = useState<PickedProduct[]>();
  const { data, isError, refetch } = useQuery({
    queryKey: productKeys.accessories(productId),
    queryFn: () => productService.getAccessories(productId),
  });
  const mutation = useApiMutation({
    mutationFn: (accessories: PickedProduct[]) =>
      productService.updateAccessories(productId, accessories.map((accessory) => accessory.id)),
    successMessage: t("product.accessories.success"),
    invalidateKeys: [productKeys.accessories(productId)],
    onSuccess: () => setDraft(undefined),
  });

  if (isError) return <ErrorState onRetry={() => refetch()} />;
  if (!data) return <Spinner />;

  return (
    <div className="space-y-4">
      <p className="text-sm text-ink-muted">{t("product.accessories.hint")}</p>
      <ProductPicker
        label={t("product.accessories.title")}
        value={draft ?? data.map(({ id, name }) => ({ id, name }))}
        onChange={setDraft}
        maxCount={MAX_ACCESSORIES}
        excludeId={productId}
      />
      <Button disabled={!draft} isLoading={mutation.isPending} onClick={() => draft && mutation.mutate(draft)}>
        {t("common.save")}
      </Button>
    </div>
  );
};
