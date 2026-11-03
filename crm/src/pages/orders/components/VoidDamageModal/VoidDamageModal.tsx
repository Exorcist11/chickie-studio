import React, { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { AlertTriangle } from "lucide-react";
import { Modal } from "../../../../components/common/Modal";
import { Button } from "../../../../components/ui/Button";
import { TextArea } from "../../../../components/ui/TextArea";
import { DamageResponse } from "../../../../types/damage";
import styles from "./VoidDamageModal.module.scss";

export interface VoidDamageModalProps {
  open: boolean;
  damage: DamageResponse | null;
  loading?: boolean;
  onClose: () => void;
  onConfirm: (damageId: number, reason: string) => Promise<void>;
}

export const VoidDamageModal: React.FC<VoidDamageModalProps> = ({
  open,
  damage,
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

  if (!damage) return null;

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
      setErrorReason(t("damage.errors.voidReasonMin"));
      return;
    }

    await onConfirm(damage.id, reason.trim());
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={
        <div className="flex items-center gap-2 text-red-600">
          <AlertTriangle className="w-5 h-5 text-red-600" />
          <span>{t("damage.voidConfirmTitle")}</span>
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
            {loading ? t("common.processing") : t("damage.voidBtn")}
          </Button>
        </div>
      }
    >
      <form onSubmit={handleSubmit} className={styles.modalBody}>
        {/* Hộp thoại cảnh báo */}
        <div className={styles.warningBox}>
          <AlertTriangle className={styles.warningIcon} />
          <div>
            <p className="font-semibold mb-1">{t("damage.voidConfirmTitle")}</p>
            <p>{t("damage.voidConfirmMessage")}</p>
          </div>
        </div>

        {/* Thông tin biên bản bị hủy */}
        <div className={styles.damageInfoCard}>
          <div className={styles.infoItem}>
            <span className={styles.infoLabel}>{t("damage.damageCode")}</span>
            <span className={styles.infoValue}>{damage.damageCode}</span>
          </div>
          <div className={styles.infoItem}>
            <span className={styles.infoLabel}>{t("damage.feeAmount")}</span>
            <span className={styles.infoValue}>{formatCurrency(damage.feeAmount)}</span>
          </div>
          <div className={styles.infoItem}>
            <span className={styles.infoLabel}>{t("damage.damageType")}</span>
            <span className={styles.infoValue}>
              {t(`damage.types.${damage.damageType}`)}
            </span>
          </div>
          <div className={styles.infoItem}>
            <span className={styles.infoLabel}>{t("damage.recordedBy")}</span>
            <span className={styles.infoValue}>{damage.createdBy}</span>
          </div>
        </div>

        {/* Nhập lý do hủy bắt buộc */}
        <div className={styles.fieldGroup}>
          <label className={styles.fieldLabel}>
            {t("damage.voidReasonLabel")}
            <span className={styles.required}>*</span>
          </label>
          <TextArea
            value={reason}
            onChange={handleReasonChange}
            placeholder={t("damage.voidReasonPlaceholder")}
            rows={3}
            error={errorReason || undefined}
          />
        </div>
      </form>
    </Modal>
  );
};
