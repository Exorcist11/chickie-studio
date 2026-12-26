import React from "react";
import { useTranslation } from "react-i18next";
import { z } from "zod";
import { FormModal } from "../../../../components/common/FormModal";
import { ImageUrlField } from "../../../../components/common/ImageUrlField";
import { ProductPicker } from "../../../../components/common/ProductPicker";
import { CurrencyField } from "../../../../components/ui/CurrencyField";
import { Switch } from "../../../../components/ui/Switch";
import { TextArea } from "../../../../components/ui/TextArea";
import { TextField } from "../../../../components/ui/TextField";
import { promotionKeys } from "../../../../hooks/queries/promotionKeys";
import { useApiMutation } from "../../../../hooks/useApiMutation";
import { useZodForm } from "../../../../hooks/useZodForm";
import { promotionService } from "../../../../services/promotion.service";
import { Combo, ComboInput } from "../../../../types/promotion";
import { optionalText, positiveMoney, requiredText } from "../../../../utils/validators";

const MIN_PRODUCTS = 2;
const MAX_PRODUCTS = 10;

const comboSchema = z.object({
  name: requiredText(150),
  description: optionalText(5000),
  images: z.array(z.string()),
  rentalPrice: positiveMoney,
  depositPrice: positiveMoney,
  products: z.array(z.object({ id: z.number(), name: z.string() })).min(MIN_PRODUCTS, "validation.comboProducts"),
  isActive: z.boolean(),
});

export interface ComboFormModalProps {
  combo?: Combo;
  onClose: () => void;
}

export const ComboFormModal: React.FC<ComboFormModalProps> = ({ combo, onClose }) => {
  const { t } = useTranslation();
  const form = useZodForm(comboSchema, {
    name: combo?.name ?? "",
    description: combo?.description ?? "",
    images: combo?.imageUrl ? [combo.imageUrl] : [],
    rentalPrice: combo?.rentalPrice ?? 0,
    depositPrice: combo?.depositPrice ?? 0,
    products: (combo?.products ?? []).map(({ id, name }) => ({ id, name })),
    isActive: combo?.isActive ?? true,
  });
  const mutation = useApiMutation({
    mutationFn: (data: ComboInput) => (combo ? promotionService.updateCombo(combo.id, data) : promotionService.createCombo(data)),
    successMessage: t("combos.saveSuccess"),
    invalidateKeys: [promotionKeys.combos()],
    onSuccess: onClose,
  });

  const handleSubmit = () => {
    const data = form.validate();
    if (!data) return;
    const { images, products, ...rest } = data;
    // Giữ slug cũ khi sửa để không làm hỏng đường dẫn đã chia sẻ
    mutation.mutate({ ...rest, slug: combo?.slug, imageUrl: images[0], productIds: products.map((product) => product.id) });
  };

  return (
    <FormModal title={combo ? t("combos.edit") : t("combos.create")} maxWidth="xl" onClose={onClose} onSubmit={handleSubmit} isSubmitting={mutation.isPending}>
      <TextField label={t("combos.name")} value={form.values.name} onChange={(e) => form.setValue("name", e.target.value)} error={form.errorOf("name")} />
      <ProductPicker label={t("combos.products")} value={form.values.products} maxCount={MAX_PRODUCTS} onChange={(products) => form.setValue("products", products)} error={form.errorOf("products")} />
      <div className="grid gap-4 sm:grid-cols-2">
        <CurrencyField label={t("combos.rentalPrice")} value={form.values.rentalPrice} onChange={(value) => form.setValue("rentalPrice", value)} error={form.errorOf("rentalPrice")} />
        <CurrencyField label={t("combos.depositPrice")} value={form.values.depositPrice} onChange={(value) => form.setValue("depositPrice", value)} error={form.errorOf("depositPrice")} />
      </div>
      <TextArea label={t("combos.description")} rows={3} value={form.values.description} onChange={(e) => form.setValue("description", e.target.value)} error={form.errorOf("description")} />
      <ImageUrlField label={t("combos.image")} value={form.values.images} onChange={(images) => form.setValue("images", images)} />
      <Switch label={t("common.showOnWebsite")} checked={form.values.isActive} onCheckedChange={(isActive) => form.setValue("isActive", isActive)} />
    </FormModal>
  );
};
