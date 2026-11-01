import React, { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { AlertCircle, Clock, Calendar } from "lucide-react";
import { Modal } from "../../../../components/common/Modal";
import { Button } from "../../../../components/ui/Button";
import { Input } from "../../../../components/ui/Input";
import { TextArea } from "../../../../components/ui/TextArea";
import { BookingResponse, ExtendHoldInput } from "../../../../types/booking";
import styles from "./ExtendHoldModal.module.scss";

export interface ExtendHoldModalProps {
  open: boolean;
  booking: BookingResponse | null;
  loading?: boolean;
  onClose: () => void;
  onConfirm: (data: ExtendHoldInput) => Promise<void>;
}

export const ExtendHoldModal: React.FC<ExtendHoldModalProps> = ({
  open,
  booking,
  loading = false,
  onClose,
  onConfirm,
}) => {
  const { t } = useTranslation();
  const [additionalMinutes, setAdditionalMinutes] = useState<number>(60);
  const [reason, setReason] = useState<string>("");
  const [errorDuration, setErrorDuration] = useState<string | null>(null);
  const [errorReason, setErrorReason] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setAdditionalMinutes(60);
      setReason("");
      setErrorDuration(null);
      setErrorReason(null);
    }
  }, [open]);

  if (!booking) return null;

  const extensionCount = booking.extensionCount || 0;
  const isMaxReached = extensionCount >= 3;

  const formatDeadline = (dateStr?: string | null) => {
    if (!dateStr) return "Chưa xác định";
    try {
      const date = new Date(dateStr);
      return date.toLocaleString("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      });
    } catch {
      return dateStr;
    }
  };

  const handlePresetSelect = (minutes: number) => {
    setAdditionalMinutes(minutes);
    setErrorDuration(null);
  };

  const handleDurationChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = Number(e.target.value);
    setAdditionalMinutes(val);
    if (val < 1 || val > 120) {
      setErrorDuration(t("orders.extendHold.durationInvalid"));
    } else {
      setErrorDuration(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isMaxReached) return;

    let hasError = false;

    if (!additionalMinutes || additionalMinutes < 1 || additionalMinutes > 120) {
      setErrorDuration(t("orders.extendHold.durationInvalid"));
      hasError = true;
    } else {
      setErrorDuration(null);
    }

    if (!reason.trim() || reason.trim().length < 5) {
      setErrorReason(t("orders.extendHold.reasonRequired"));
      hasError = true;
    } else {
      setErrorReason(null);
    }

    if (hasError) return;

    await onConfirm({
      additionalMinutes,
      reason: reason.trim(),
    });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t("orders.extendHold.title")}
      maxWidth="md"
      footer={
        <div className={styles.footerActions}>
          <Button variant="outline" onClick={onClose} disabled={loading}>
            {t("common.cancel")}
          </Button>
          <Button
            variant="primary"
            onClick={handleSubmit}
            loading={loading}
            disabled={isMaxReached}
          >
            {t("orders.extendHold.submitBtn")}
          </Button>
        </div>
      }
    >
      <form onSubmit={handleSubmit} className={styles.modalContent}>
        {/* Info card */}
        <div className={styles.infoCard}>
          <div className={styles.infoRow}>
            <span className={styles.infoLabel}>{t("orders.extendHold.bookingCode")}:</span>
            <span className={styles.monoCode}>{booking.bookingCode}</span>
          </div>

          <div className={styles.infoRow}>
            <span className={styles.infoLabel}>{t("orders.extendHold.customer")}:</span>
            <span className={styles.infoValue}>
              {booking.customerName} ({booking.customerPhone})
            </span>
          </div>

          <div className={styles.infoRow}>
            <span className={styles.infoLabel}>{t("orders.extendHold.currentDeadline")}:</span>
            <span className={styles.infoValue}>
              {formatDeadline(booking.holdExpiresAt)}
            </span>
          </div>

          <div className={styles.infoRow}>
            <span className={styles.infoLabel}>{t("orders.extendHold.extensionCount")}:</span>
            <span
              className={`${styles.extensionBadge} ${isMaxReached ? styles.maxReached : ""}`}
            >
              <Clock className="w-3 h-3" />
              {extensionCount} / 3
            </span>
          </div>
        </div>

        {/* Max extensions reached alert */}
        {isMaxReached && (
          <div className={styles.maxAlert} role="alert">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span>{t("orders.extendHold.maxExtensionsReached")}</span>
          </div>
        )}

        {/* Form fields */}
        <div className={styles.formSection}>
          <div className={styles.fieldGroup}>
            <label className={styles.fieldLabel} htmlFor="additionalMinutes">
              {t("orders.extendHold.durationLabel")}
            </label>
            <div className={styles.presetButtons}>
              <button
                type="button"
                className={`${styles.presetBtn} ${additionalMinutes === 30 ? styles.activePreset : ""}`}
                onClick={() => handlePresetSelect(30)}
                disabled={isMaxReached}
              >
                {t("orders.extendHold.preset30")}
              </button>
              <button
                type="button"
                className={`${styles.presetBtn} ${additionalMinutes === 60 ? styles.activePreset : ""}`}
                onClick={() => handlePresetSelect(60)}
                disabled={isMaxReached}
              >
                {t("orders.extendHold.preset60")}
              </button>
              <button
                type="button"
                className={`${styles.presetBtn} ${additionalMinutes === 120 ? styles.activePreset : ""}`}
                onClick={() => handlePresetSelect(120)}
                disabled={isMaxReached}
              >
                {t("orders.extendHold.preset120")}
              </button>
            </div>
            <Input
              id="additionalMinutes"
              type="number"
              min={1}
              max={120}
              value={additionalMinutes}
              onChange={handleDurationChange}
              disabled={isMaxReached}
              error={errorDuration || undefined}
            />

          </div>

          <div className={styles.fieldGroup}>
            <label className={styles.fieldLabel} htmlFor="extendReason">
              {t("orders.extendHold.reasonLabel")} <span className="text-red-500">*</span>
            </label>
            <TextArea
              id="extendReason"
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                if (e.target.value.trim().length >= 5) {
                  setErrorReason(null);
                }
              }}
              placeholder={t("orders.extendHold.reasonPlaceholder")}
              rows={3}
              disabled={isMaxReached}
              error={errorReason || undefined}
            />

          </div>
        </div>
      </form>
    </Modal>
  );
};
