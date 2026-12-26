import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { FormModal } from "../../../../components/common/FormModal";
import { Select } from "../../../../components/ui/Select";
import { TextArea } from "../../../../components/ui/TextArea";
import { bookingKeys } from "../../../../hooks/queries/bookingKeys";
import { useProductDetailQuery } from "../../../../hooks/queries/productKeys";
import { useApiMutation } from "../../../../hooks/useApiMutation";
import { bookingService } from "../../../../services/booking.service";
import { BookingItemResponse } from "../../../../types/booking";

export interface ChangeVariantModalProps {
  bookingId: number;
  item: BookingItemResponse;
  onClose: () => void;
}

/** Đổi size / màu cho một món trước khi bàn giao. */
export const ChangeVariantModal: React.FC<ChangeVariantModalProps> = ({ bookingId, item, onClose }) => {
  const { t } = useTranslation();
  const [variantId, setVariantId] = useState("");
  const [reason, setReason] = useState("");
  const { data: product } = useProductDetailQuery(item.productId ?? 0);
  const variants = (product?.variants ?? []).filter((variant) => variant.id !== item.variantId);
  const mutation = useApiMutation({
    mutationFn: () => bookingService.changeMemberVariant(bookingId, item.id, Number(variantId), reason.trim()),
    successMessage: t("orders.changeVariant.success"),
    invalidateKeys: [bookingKeys.all],
    onSuccess: onClose,
  });

  return (
    <FormModal
      title={t("orders.changeVariant.title")}
      subtitle={[item.memberName, item.productName, item.variantSize].filter(Boolean).join(" · ")}
      maxWidth="md"
      onClose={onClose}
      isDisabled={!variantId || !reason.trim()}
      isSubmitting={mutation.isPending}
      onSubmit={() => mutation.mutate()}
    >
      <Select
        label={t("orders.changeVariant.newVariant")}
        value={variantId}
        onChange={(event) => setVariantId(event.target.value)}
        options={[
          { value: "", label: t("orders.changeVariant.choose") },
          ...variants.map((variant) => ({ value: String(variant.id), label: `${variant.size} · ${variant.color}` })),
        ]}
      />
      <TextArea label={t("orders.changeVariant.reason")} rows={2} maxLength={255} value={reason} onChange={(event) => setReason(event.target.value)} />
    </FormModal>
  );
};
