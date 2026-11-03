import React, { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { AlertTriangle } from "lucide-react";
import { Modal } from "../../../../components/common/Modal";
import { Button } from "../../../../components/ui/Button";
import { TextArea } from "../../../../components/ui/TextArea";
import { PaymentResponse } from "../../../../types/payment";
import styles from "./VoidPaymentModal.module.scss";

export interface VoidPaymentModalProps {
  open: boolean;
  payment: PaymentResponse | null;
  loading?: boolean;
  onClose: () => void;
  onConfirm: (paymentId: number, reason: string) => Promise<void>;
}

export const VoidPaymentModal: React.FC<VoidPaymentModalProps> = ({
  open,
  payment,
  loading = false,
  onClose,
  onConfirm,
}) => {
  const { t } = useTranslation();
  const [reason, setReason] = useState<string>("");
  const [errorReason, setErrorReason] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setReason("");
      setErrorReason(null);
    }
  }, [open]);

  if (!payment) return null;

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat("vi-VN", {
      style: "currency",
      currency: "VND",
    }).format(val);
  };

  const handleReasonChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    setReason(val);
    if (val.trim().length >= 5) {
      setErrorReason(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (reason.trim().length < 5) {
      setErrorReason(t("payments.errors.reasonMin"));
      return;
    }

    await onConfirm(payment.id, reason.trim());
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={
        <div className="flex items-center gap-2 text-red-600">
          <AlertTriangle className="w-5 h-5 text-red-600" />
          <span>{t("payments.voidTitle")}</span>
        </div>
      }
      maxWidth="md"
      footer={
        <div className={styles.modalFooter}>
          <Button variant="outline" onClick={onClose} disabled={loading}>
            {t("common.cancel")}
          </Button>
          <Button
            variant="destructive"
            onClick={handleSubmit}
            disabled={loading || reason.trim().length < 5}
          >
            {loading ? t("common.processing") : t("payments.voidBtn")}
          </Button>
        </div>
      }
    >
      <form onSubmit={handleSubmit} className={styles.modalBody}>
        {/* Hộp thoại cảnh báo */}
        <div className={styles.warningBox}>
          <AlertTriangle className={styles.warningIcon} />
          <div>
            <p className="font-semibold mb-1">{t("payments.voidConfirm")}</p>
            <p>{t("payments.voidWarning")}</p>
          </div>
        </div>

        {/* Thông tin phiếu thu bị hủy */}
        <div className={styles.paymentInfoCard}>
          <div className={styles.infoItem}>
            <span className={styles.infoLabel}>{t("payments.receiptCode")}</span>
            <span className={styles.infoValue}>{payment.paymentCode}</span>
          </div>
          <div className={styles.infoItem}>
            <span className={styles.infoLabel}>{t("payments.amount")}</span>
            <span className={styles.infoValue}>{formatCurrency(payment.amount)}</span>
          </div>
          <div className={styles.infoItem}>
            <span className={styles.infoLabel}>{t("payments.method")}</span>
            <span className={styles.infoValue}>
              {t(`payments.methods.${payment.paymentMethod}`)}
            </span>
          </div>
          <div className={styles.infoItem}>
            <span className={styles.infoLabel}>{t("payments.creator")}</span>
            <span className={styles.infoValue}>{payment.createdBy}</span>
          </div>
        </div>

        {/* Nhập lý do hủy bắt buộc */}
        <div className={styles.fieldGroup}>
          <label className={styles.fieldLabel}>
            {t("payments.voidReasonLabel")}
            <span className={styles.required}>*</span>
          </label>
          <TextArea
            value={reason}
            onChange={handleReasonChange}
            placeholder={t("payments.voidReasonPlaceholder")}
            rows={3}
            error={errorReason || undefined}
          />
        </div>
      </form>
    </Modal>
  );
};
