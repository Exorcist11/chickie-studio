import React from "react";
import { useTranslation } from "react-i18next";
import { z } from "zod";
import { FormModal } from "../../../../components/common/FormModal";
import { CurrencyField } from "../../../../components/ui/CurrencyField";
import { TextArea } from "../../../../components/ui/TextArea";
import { TextField } from "../../../../components/ui/TextField";
import { laundryKeys } from "../../../../hooks/queries/laundryKeys";
import { useApiMutation } from "../../../../hooks/useApiMutation";
import { useZodForm } from "../../../../hooks/useZodForm";
import { laundryService } from "../../../../services/laundry.service";
import { LaundryTask } from "../../../../types/laundry";
import { toIsoDate } from "../../../../utils/format";
import { optionalText, requiredText } from "../../../../utils/validators";

const buildSchema = (isUpdate: boolean) =>
  z.object({
    vendorName: isUpdate ? optionalText(100) : requiredText(100),
    expectedReadyDate: z.string().min(1, "validation.required"),
    cost: z.number().nonnegative("validation.nonNegative"),
    issueDescription: optionalText(500),
  });

export interface VendorModalProps {
  task: LaundryTask;
  isUpdate: boolean;
  onClose: () => void;
}

/** Gửi món đồ cho tiệm giặt / thợ sửa, hoặc cập nhật chi phí và ngày hẹn. */
export const VendorModal: React.FC<VendorModalProps> = ({ task, isUpdate, onClose }) => {
  const { t } = useTranslation();
  const form = useZodForm(buildSchema(isUpdate), {
    vendorName: task.vendorName ?? "",
    expectedReadyDate: task.expectedReadyDate ?? toIsoDate(new Date()),
    cost: task.cost,
    issueDescription: task.issueDescription ?? "",
  });
  const mutation = useApiMutation({
    mutationFn: ({ vendorName, ...data }: typeof form.values) =>
      isUpdate ? laundryService.updateTask(task.id, data) : laundryService.sendToVendor({ logId: task.id, vendorName, ...data }),
    successMessage: t("laundry.actionSuccess"),
    invalidateKeys: [laundryKeys.all],
    onSuccess: onClose,
  });

  return (
    <FormModal
      title={isUpdate ? t("laundry.updateTask") : t("laundry.sendVendor")}
      subtitle={`${task.productName} · ${task.barcode}`}
      onClose={onClose}
      isSubmitting={mutation.isPending}
      onSubmit={() => {
        const data = form.validate();
        if (data) mutation.mutate(data);
      }}
    >
      {!isUpdate && (
        <TextField label={t("laundry.vendorName")} value={form.values.vendorName} onChange={(e) => form.setValue("vendorName", e.target.value)} error={form.errorOf("vendorName")} />
      )}
      <TextField type="date" label={t("laundry.expectedReadyDate")} value={form.values.expectedReadyDate} onChange={(e) => form.setValue("expectedReadyDate", e.target.value)} error={form.errorOf("expectedReadyDate")} />
      <CurrencyField label={t("laundry.cost")} value={form.values.cost} onChange={(value) => form.setValue("cost", value)} error={form.errorOf("cost")} />
      <TextArea label={t("laundry.issueDescription")} rows={3} value={form.values.issueDescription} onChange={(e) => form.setValue("issueDescription", e.target.value)} error={form.errorOf("issueDescription")} />
    </FormModal>
  );
};
