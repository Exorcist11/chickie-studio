import React, { useState, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { AlertTriangle, Clock, Upload, X, ShieldAlert } from "lucide-react";
import { Modal } from "../../../../components/common/Modal";
import { Button } from "../../../../components/ui/Button";
import { CurrencyField } from "../../../../components/ui/CurrencyField";
import { TextArea } from "../../../../components/ui/TextArea";
import { Spinner } from "../../../../components/ui/Spinner";
import { BookingItemResponse } from "../../../../types/booking";
import { DamageType, AssessDamageRequest } from "../../../../types/damage";
import { useCalculateLateFeeQuery } from "../../../../hooks/queries/useDamage";
import { uploadService } from "../../../../services/upload.service";
import styles from "./AddDamageModal.module.scss";

export interface AddDamageModalProps {
  open: boolean;
  bookingId: number;
  bookingCode: string;
  items?: BookingItemResponse[];
  loading?: boolean;
  onClose: () => void;
  onConfirm: (data: AssessDamageRequest) => Promise<void>;
}

const DAMAGE_TYPES: DamageType[] = [
  "LATE_RETURN",
  "STAIN_HEAVY",
  "TORN_SEAM",
  "LOST_ACCESSORY",
  "MAJOR_DAMAGE",
  "HARDWARE_DAMAGE",
];

export const AddDamageModal: React.FC<AddDamageModalProps> = ({
  open,
  bookingId,
  bookingCode,
  items = [],
  loading = false,
  onClose,
  onConfirm,
}) => {
  const { t } = useTranslation();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [bookingItemId, setBookingItemId] = useState<number | null>(null);
  const [damageType, setDamageType] = useState<DamageType>("STAIN_HEAVY");
  const [feeAmount, setFeeAmount] = useState<number>(0);
  const [description, setDescription] = useState<string>("");
  const [evidenceImageUrl, setEvidenceImageUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState<boolean>(false);
  const [formError, setFormError] = useState<string | null>(null);

  const { data: lateFeeData, isLoading: isCalculatingLateFee } = useCalculateLateFeeQuery(
    bookingId,
    open && damageType === "LATE_RETURN"
  );

  useEffect(() => {
    if (open) {
      setBookingItemId(items.length === 1 ? items[0].id : null);
      setDamageType("STAIN_HEAVY");
      setFeeAmount(0);
      setDescription("");
      setEvidenceImageUrl(null);
      setUploading(false);
      setFormError(null);
    }
  }, [open, items]);

  const isPhysicalDamage =
    damageType === "STAIN_HEAVY" ||
    damageType === "TORN_SEAM" ||
    damageType === "MAJOR_DAMAGE" ||
    damageType === "HARDWARE_DAMAGE";

  const handleApplyLateFee = () => {
    if (lateFeeData) {
      setFeeAmount(lateFeeData.suggestedLateFee);
      if (lateFeeData.explanation) {
        setDescription(lateFeeData.explanation);
      }
      setFormError(null);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setFormError(null);
    try {
      const url = await uploadService.uploadImage(file);
      setEvidenceImageUrl(url);
    } catch {
      setFormError(t("damage.uploadError"));
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handleRemoveImage = () => {
    setEvidenceImageUrl(null);
  };

  const validate = (): boolean => {
    if (feeAmount <= 0) {
      setFormError(t("damage.errors.feePositive"));
      return false;
    }

    if (isPhysicalDamage && feeAmount >= 100000 && !evidenceImageUrl) {
      setFormError(t("damage.errors.evidenceRequired"));
      return false;
    }

    setFormError(null);
    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    await onConfirm({
      bookingId,
      bookingItemId: bookingItemId || undefined,
      damageType,
      feeAmount,
      description: description.trim() ? description.trim() : undefined,
      evidenceImageUrl: evidenceImageUrl || undefined,
    });
  };

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat("vi-VN", {
      style: "currency",
      currency: "VND",
    }).format(val);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={
        <div className="flex items-center gap-2">
          <ShieldAlert className="w-5 h-5 text-burgundy" />
          <span>
            {t("damage.addBtn")} - {bookingCode}
          </span>
        </div>
      }
      maxWidth="md"
      footer={
        <div className={styles.modalFooter}>
          <Button variant="outline" onClick={onClose} disabled={loading || uploading}>
            {t("common.cancel")}
          </Button>
          <Button
            variant="primary"
            onClick={handleSubmit}
            disabled={loading || uploading || feeAmount <= 0}
          >
            {loading ? t("common.processing") : t("damage.addBtn")}
          </Button>
        </div>
      }
    >
      <form onSubmit={handleSubmit} className={styles.modalBody}>
        {/* Chọn món đồ bị ảnh hưởng */}
        <div className={styles.fieldGroup}>
          <label className={styles.fieldLabel} htmlFor="affected-item-select">
            {t("damage.itemAffected")}
          </label>
          <select
            id="affected-item-select"
            className={styles.selectInput}
            value={bookingItemId || ""}
            onChange={(e) => setBookingItemId(e.target.value ? Number(e.target.value) : null)}
          >
            <option value="">{t("damage.entireBooking")}</option>
            {items.map((item) => (
              <option key={item.id} value={item.id}>
                {item.productName || "Sản phẩm"}
                {item.variantSize ? ` - Size ${item.variantSize}` : ""}
                {item.productItemCode ? ` (${item.productItemCode})` : ""}
              </option>
            ))}
          </select>
        </div>

        {/* Chọn loại phụ phí / hư hại */}
        <div className={styles.fieldGroup}>
          <label className={styles.fieldLabel} htmlFor="damage-type-select">
            {t("damage.damageType")}
            <span className={styles.requiredStar}>*</span>
          </label>
          <select
            id="damage-type-select"
            className={styles.selectInput}
            value={damageType}
            onChange={(e) => {
              const newType = e.target.value as DamageType;
              setDamageType(newType);
              setFormError(null);
            }}
          >
            {DAMAGE_TYPES.map((type) => (
              <option key={type} value={type}>
                {t(`damage.types.${type}`)}
              </option>
            ))}
          </select>
        </div>

        {/* Khối gợi ý phí trễ hạn nếu chọn LATE_RETURN */}
        {damageType === "LATE_RETURN" && (
          <div className={styles.lateFeeBox}>
            <div className={styles.lateFeeHeader}>
              <div className={styles.lateFeeTitle}>
                <Clock className="w-4 h-4 text-amber-700" />
                <span>{t("damage.lateFeeSuggestion")}</span>
              </div>
              {isCalculatingLateFee && <Spinner size="sm" />}
            </div>
            {lateFeeData && (
              <>
                <p className={styles.lateFeeDetails}>
                  {lateFeeData.explanation ||
                    t("damage.lateDays", { days: lateFeeData.daysLate })}
                  {lateFeeData.eligibleForGracePeriod && (
                    <span className="block font-medium text-amber-800">
                      {t("damage.gracePeriodNote")}
                    </span>
                  )}
                </p>
                {lateFeeData.suggestedLateFee > 0 && (
                  <button
                    type="button"
                    className={styles.applyLateFeeBtn}
                    onClick={handleApplyLateFee}
                  >
                    {t("damage.applyLateFeeBtn", {
                      amount: formatCurrency(lateFeeData.suggestedLateFee),
                    })}
                  </button>
                )}
              </>
            )}
          </div>
        )}

        {/* Số tiền phụ phí / đền bù */}
        <div className={styles.fieldGroup}>
          <CurrencyField
            label={t("damage.feeAmount")}
            value={feeAmount}
            onChange={(val) => {
              setFeeAmount(val);
              setFormError(null);
            }}
            min={0}
            required
          />
        </div>

        {/* Tải ảnh bằng chứng hiện trạng */}
        <div className={styles.fieldGroup}>
          <label className={styles.fieldLabel}>
            {t("damage.evidencePhoto")}
            {isPhysicalDamage && feeAmount >= 100000 && (
              <span className={styles.requiredStar}>*</span>
            )}
          </label>
          <div className={styles.uploadContainer}>
            {uploading ? (
              <div className={styles.uploadingBox}>
                <Spinner size="sm" />
                <span>{t("common.processing")}</span>
              </div>
            ) : evidenceImageUrl ? (
              <div className={styles.imagePreviewWrapper}>
                <img
                  src={evidenceImageUrl}
                  alt="Evidence"
                  className={styles.previewThumb}
                />
                <button
                  type="button"
                  className={styles.removeThumbBtn}
                  onClick={handleRemoveImage}
                  title={t("damage.removeImage")}
                  aria-label="remove-evidence-image"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <div
                className={styles.uploadDropzone}
                onClick={() => fileInputRef.current?.click()}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    fileInputRef.current?.click();
                  }
                }}
              >
                <Upload className={styles.uploadIcon} />
                <span className={styles.uploadPromptText}>
                  {t("damage.uploadEvidencePrompt")}
                </span>
                <span className={styles.uploadPromptSub}>JPG, PNG, WEBP (Max 5MB)</span>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className={styles.hiddenFileInput}
                  onChange={handleFileChange}
                />
              </div>
            )}
          </div>
        </div>

        {/* Mô tả chi tiết */}
        <div className={styles.fieldGroup}>
          <label className={styles.fieldLabel}>{t("damage.description")}</label>
          <TextArea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={t("damage.descriptionPlaceholder")}
            rows={3}
          />
        </div>

        {/* Thông báo lỗi validation */}
        {formError && (
          <div className="flex items-center gap-2 p-2 bg-red-50 border border-red-200 rounded text-xs text-red-600 font-medium">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{formError}</span>
          </div>
        )}
      </form>
    </Modal>
  );
};
