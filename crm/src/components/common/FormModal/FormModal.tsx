import React, { useId } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "../../ui/Button";
import { Modal, ModalProps } from "../Modal";

export interface FormModalProps extends Pick<ModalProps, "title" | "subtitle" | "maxWidth" | "children"> {
  onClose: () => void;
  onSubmit: () => void;
  isSubmitting?: boolean;
  isDisabled?: boolean;
  submitText?: string;
  isDestructive?: boolean;
}

/** Hộp thoại chứa form với nút Hủy / Lưu thống nhất. Mount khi mở để form luôn bắt đầu từ giá trị mới. */
export const FormModal: React.FC<FormModalProps> = ({
  title,
  subtitle,
  maxWidth = "lg",
  children,
  onClose,
  onSubmit,
  isSubmitting,
  isDisabled,
  submitText,
  isDestructive,
}) => {
  const { t } = useTranslation();
  const formId = useId();

  return (
    <Modal
      open
      onClose={onClose}
      title={title}
      subtitle={subtitle}
      maxWidth={maxWidth}
      footer={
        <div className="flex justify-end gap-3">
          <Button type="button" variant="secondary" onClick={onClose}>
            {t("common.cancel")}
          </Button>
          <Button
            type="submit"
            form={formId}
            variant={isDestructive ? "destructive" : "primary"}
            isLoading={isSubmitting}
            disabled={isDisabled || isSubmitting}
          >
            {submitText ?? t("common.save")}
          </Button>
        </div>
      }
    >
      <form
        id={formId}
        noValidate
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit();
        }}
      >
        {children}
      </form>
    </Modal>
  );
};
