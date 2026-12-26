import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { TextArea } from "../../ui/TextArea";
import { FormModal } from "../FormModal";

export interface ReasonModalProps {
  title: string;
  description?: string;
  label: string;
  minLength?: number;
  maxLength?: number;
  submitText?: string;
  isDestructive?: boolean;
  isSubmitting?: boolean;
  onClose: () => void;
  onConfirm: (reason: string) => void;
}

/** Xác nhận một thao tác kèm lý do hoặc ghi chú. minLength = 0 nghĩa là không bắt buộc. */
export const ReasonModal: React.FC<ReasonModalProps> = ({
  title,
  description,
  label,
  minLength = 1,
  maxLength = 500,
  submitText,
  isDestructive,
  isSubmitting,
  onClose,
  onConfirm,
}) => {
  const { t } = useTranslation();
  const [reason, setReason] = useState("");
  const [hasError, setHasError] = useState(false);

  const handleSubmit = () => {
    if (reason.trim().length < minLength) {
      setHasError(true);
      return;
    }
    onConfirm(reason.trim());
  };

  return (
    <FormModal
      title={title}
      maxWidth="md"
      onClose={onClose}
      onSubmit={handleSubmit}
      isSubmitting={isSubmitting}
      submitText={submitText ?? t("common.confirm")}
      isDestructive={isDestructive}
    >
      {description && <p className="text-sm text-ink-muted">{description}</p>}
      <TextArea
        label={label}
        value={reason}
        maxLength={maxLength}
        rows={3}
        onChange={(event) => {
          setReason(event.target.value);
          setHasError(false);
        }}
        error={hasError ? t("validation.minLength", { count: minLength }) : undefined}
      />
    </FormModal>
  );
};
