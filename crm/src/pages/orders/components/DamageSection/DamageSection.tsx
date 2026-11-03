import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { ShieldAlert, PlusCircle, Trash2, Eye } from "lucide-react";
import { Button } from "../../../../components/ui/Button";
import { Spinner } from "../../../../components/ui/Spinner";
import { Modal } from "../../../../components/common/Modal";
import { useAuth } from "../../../../context/AuthContext";
import { useDamageSummaryQuery } from "../../../../hooks/queries/useDamage";
import { DamageResponse } from "../../../../types/damage";
import styles from "./DamageSection.module.scss";

export interface DamageSectionProps {
  bookingId: number;
  bookingCode: string;
  bookingStatus: string;
  onOpenAddModal: () => void;
  onOpenVoidModal: (damage: DamageResponse) => void;
}

export const DamageSection: React.FC<DamageSectionProps> = ({
  bookingId,
  bookingStatus,
  onOpenAddModal,
  onOpenVoidModal,
}) => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const isAdmin = user?.role === "ROLE_ADMIN";

  const [previewImage, setPreviewImage] = useState<string | null>(null);

  const { data: summary, isLoading } = useDamageSummaryQuery(bookingId);

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat("vi-VN", {
      style: "currency",
      currency: "VND",
    }).format(val);
  };

  const formatDate = (dateStr: string) => {
    if (!dateStr) return "";
    try {
      const d = new Date(dateStr);
      return d.toLocaleString("vi-VN", {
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

  const isTerminal = bookingStatus === "CANCELLED" || bookingStatus === "COMPLETED";
  const canAssess = !isTerminal;

  if (isLoading) {
    return (
      <div className="flex justify-center p-6 bg-white rounded-lg border border-stone-200">
        <Spinner size="md" />
      </div>
    );
  }

  const damages = summary?.damages || [];
  const totalActiveDamages = summary?.totalActiveDamages || 0;

  return (
    <>
      <div className={styles.sectionContainer}>
        {/* Header */}
        <div className={styles.sectionHeader}>
          <div className={styles.titleWrapper}>
            <ShieldAlert className={styles.titleIcon} />
            <h4 className={styles.sectionTitle}>
              {t("damage.title")}
              {totalActiveDamages > 0 && (
                <span className={styles.totalBadge}>
                  {formatCurrency(totalActiveDamages)}
                </span>
              )}
            </h4>
          </div>

          {canAssess && (
            <Button
              variant="outline"
              size="sm"
              onClick={onOpenAddModal}
              className="flex items-center gap-1.5"
            >
              <PlusCircle className="w-4 h-4 text-burgundy" />
              <span>{t("damage.addBtn")}</span>
            </Button>
          )}
        </div>

        {/* Danh sách các khoản hư hại / phụ phí */}
        {damages.length === 0 ? (
          <div className={styles.emptyState}>
            <p>{t("damage.emptyDamages")}</p>
          </div>
        ) : (
          <div className={styles.tableContainer}>
            <table className={styles.damageTable}>
              <thead>
                <tr>
                  <th>{t("damage.damageCode")}</th>
                  <th>{t("damage.itemAffected")}</th>
                  <th>{t("damage.feeAmount")}</th>
                  <th>{t("damage.evidencePhoto")}</th>
                  <th>{t("damage.status")}</th>
                  <th>{t("damage.recordedBy")}</th>
                  {isAdmin && <th>{t("damage.actions")}</th>}
                </tr>
              </thead>
              <tbody>
                {damages.map((item) => (
                  <tr key={item.id}>
                    {/* Mã biên bản */}
                    <td className={styles.codeCell}>{item.damageCode}</td>

                    {/* Món đồ / Loại vi phạm */}
                    <td>
                      <div className={styles.itemCell}>
                        <span className={styles.itemName}>
                          {item.productName
                            ? `${item.productName}${item.itemCode ? ` (${item.itemCode})` : ""}`
                            : t("damage.entireBooking")}
                        </span>
                        <span className={styles.typeBadge}>
                          {t(`damage.types.${item.damageType}`)}
                        </span>
                        {item.description && (
                          <span className="text-xs text-stone-500 italic">
                            "{item.description}"
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Số tiền phạt */}
                    <td>
                      <span className={styles.feeAmount}>
                        {formatCurrency(item.feeAmount)}
                      </span>
                    </td>

                    {/* Ảnh bằng chứng */}
                    <td>
                      {item.evidenceImageUrl ? (
                        <button
                          type="button"
                          className={styles.thumbnailBtn}
                          onClick={() => setPreviewImage(item.evidenceImageUrl || null)}
                          title={t("damage.previewEvidence")}
                          aria-label={`preview-evidence-${item.damageCode}`}
                        >
                          <img
                            src={item.evidenceImageUrl}
                            alt="Damage evidence"
                            className={styles.evidenceThumb}
                          />
                        </button>
                      ) : (
                        <span className={styles.noImageText}>-</span>
                      )}
                    </td>

                    {/* Trạng thái */}
                    <td>
                      <span
                        className={`${styles.statusPill} ${
                          item.status === "ACTIVE"
                            ? styles.statusActive
                            : item.status === "VOID"
                            ? styles.statusVoid
                            : styles.statusDisputed
                        }`}
                      >
                        {t(`damage.statuses.${item.status}`)}
                      </span>
                    </td>

                    {/* Người lập & Thời gian */}
                    <td>
                      <div className={styles.metaCell}>
                        <span className={styles.creatorName}>{item.createdBy}</span>
                        <span>{formatDate(item.createdAt)}</span>
                        {item.status === "VOID" && item.voidReason && (
                          <span className="text-xs text-red-600 italic">
                            Hủy: {item.voidReason}
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Nút thao tác Admin */}
                    {isAdmin && (
                      <td>
                        {item.status === "ACTIVE" && !isTerminal && (
                          <button
                            type="button"
                            className={styles.voidBtn}
                            onClick={() => onOpenVoidModal(item)}
                            title={t("damage.voidBtn")}
                            aria-label={`void-damage-${item.damageCode}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Lightbox Modal phóng to ảnh bằng chứng */}
      <Modal
        open={Boolean(previewImage)}
        onClose={() => setPreviewImage(null)}
        title={t("damage.previewTitle")}
        maxWidth="lg"
      >
        <div className={styles.lightboxImageWrapper}>
          {previewImage && (
            <img
              src={previewImage}
              alt="Evidence full view"
              className={styles.lightboxImg}
            />
          )}
        </div>
      </Modal>
    </>
  );
};
