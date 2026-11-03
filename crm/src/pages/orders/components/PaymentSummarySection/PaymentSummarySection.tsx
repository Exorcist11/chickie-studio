import React from "react";
import { useTranslation } from "react-i18next";
import { DollarSign, ShieldCheck, CreditCard, History, PlusCircle, Trash2, ArrowDownLeft } from "lucide-react";
import { Button } from "../../../../components/ui/Button";
import { Spinner } from "../../../../components/ui/Spinner";
import { StatusBadge } from "../../../../components/common/StatusBadge";
import { useAuth } from "../../../../context/AuthContext";
import { useBookingPaymentSummaryQuery } from "../../../../hooks/queries/usePayment";
import { TransactionType, PaymentResponse } from "../../../../types/payment";
import styles from "./PaymentSummarySection.module.scss";

export interface PaymentSummarySectionProps {
  bookingId: number;
  bookingCode: string;
  bookingStatus: string;
  onOpenCollectModal: (type: TransactionType) => void;
  onOpenVoidModal: (payment: PaymentResponse) => void;
  onOpenRefundModal?: () => void;
}

const getPercentWidthClass = (pct: number): string => {
  if (pct >= 100) return "w-full";
  if (pct >= 75) return "w-3/4";
  if (pct >= 50) return "w-1/2";
  if (pct >= 25) return "w-1/4";
  if (pct > 0) return "w-1/12";
  return "w-0";
};

export const PaymentSummarySection: React.FC<PaymentSummarySectionProps> = ({
  bookingId,
  bookingStatus,
  onOpenCollectModal,
  onOpenVoidModal,
  onOpenRefundModal,
}) => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const isAdmin = user?.role === "ROLE_ADMIN";

  const { data: summary, isLoading } = useBookingPaymentSummaryQuery(bookingId);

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

  if (isLoading) {
    return (
      <div className="flex justify-center p-6 bg-white rounded-lg border border-stone-200">
        <Spinner size="md" />
      </div>
    );
  }

  if (!summary) return null;

  // Quyền thu tiền
  const isTerminal = bookingStatus === "CANCELLED" || bookingStatus === "COMPLETED";
  const canCollectDeposit = !summary.isDepositPaidInFull && !isTerminal;
  const canCollectRental = !summary.isRentalPaidInFull && !isTerminal;

  // Quyền Void (chỉ Admin và đơn chưa bàn giao đồ / trả đồ / hoàn tất - BR-04 & BR-06)
  const isDeliveredOrDone =
    bookingStatus === "DELIVERED" || bookingStatus === "RETURNED" || bookingStatus === "COMPLETED";

  // Tính phần trăm thanh toán
  const depositPercent =
    summary.totalDepositPrice > 0
      ? Math.min(100, Math.round((summary.paidDepositPrice / summary.totalDepositPrice) * 100))
      : 100;

  const rentalPercent =
    summary.totalRentalPrice > 0
      ? Math.min(100, Math.round((summary.paidRentalPrice / summary.totalRentalPrice) * 100))
      : 100;

  return (
    <div className={styles.sectionContainer}>
      <div className={styles.sectionHeader}>
        <div className={styles.titleWrapper}>
          <DollarSign className={styles.titleIcon} />
          <h4 className={styles.titleText}>{t("payments.title")}</h4>
        </div>
        <div className="text-sm font-semibold text-stone-700">
          {t("payments.totalPaid")}:{" "}
          <span className="text-burgundy font-bold">
            {formatCurrency(summary.totalPaidAmount)}
          </span>
        </div>
      </div>

      {/* 2 Khối Tóm Tắt: Tiền cọc & Tiền thuê */}
      <div className={styles.cardsGrid}>
        {/* Card Tiền Cọc */}
        <div className={styles.summaryCard}>
          <div className={styles.cardHeader}>
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-burgundy" />
              <span className={styles.cardTitle}>{t("payments.deposit")}</span>
            </div>
            {summary.isDepositPaidInFull ? (
              <span className={styles.validPill}>{t("payments.paidInFull")}</span>
            ) : summary.paidDepositPrice > 0 ? (
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                {t("payments.partial")} ({depositPercent}%)
              </span>
            ) : (
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-stone-100 text-stone-600 border border-stone-200">
                {t("payments.unpaid")}
              </span>
            )}
          </div>

          <div className={styles.amountRow}>
            <span className={styles.amountLabel}>{t("payments.paid")}:</span>
            <span className={styles.amountValue}>
              {formatCurrency(summary.paidDepositPrice)} / {formatCurrency(summary.totalDepositPrice)}
            </span>
          </div>

          <div className={styles.progressTrack}>
            <div
              className={`${styles.progressBar} ${
                summary.isDepositPaidInFull
                  ? styles.full
                  : summary.paidDepositPrice > 0
                  ? styles.partial
                  : styles.empty
              } ${getPercentWidthClass(depositPercent)}`}
            />
          </div>

          <div className={styles.cardFooter}>
            <span className={styles.remainingText}>
              {t("payments.remaining")}:{" "}
              <strong>{formatCurrency(summary.remainingDepositPrice)}</strong>
            </span>
            {canCollectDeposit && (
              <Button
                variant="outline"
                size="sm"
                className={styles.actionBtn}
                onClick={() => onOpenCollectModal("DEPOSIT")}
              >
                <PlusCircle className="w-3.5 h-3.5 mr-1 text-burgundy" />
                <span>{t("payments.collectDeposit")}</span>
              </Button>
            )}
            {bookingStatus === "RETURNED" && onOpenRefundModal && (
              <Button
                variant="outline"
                size="sm"
                className={styles.actionBtn}
                onClick={onOpenRefundModal}
              >
                <ArrowDownLeft className="w-3.5 h-3.5 mr-1 text-emerald-600" />
                <span>{t("refund.actionBtn")}</span>
              </Button>
            )}
          </div>
        </div>

        {/* Card Tiền Thuê */}
        <div className={styles.summaryCard}>
          <div className={styles.cardHeader}>
            <div className="flex items-center gap-1.5">
              <CreditCard className="w-4 h-4 text-burgundy" />
              <span className={styles.cardTitle}>{t("payments.rentalFee")}</span>
            </div>
            {summary.isRentalPaidInFull ? (
              <span className={styles.validPill}>{t("payments.paidInFull")}</span>
            ) : summary.paidRentalPrice > 0 ? (
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                {t("payments.partial")} ({rentalPercent}%)
              </span>
            ) : (
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-stone-100 text-stone-600 border border-stone-200">
                {t("payments.unpaid")}
              </span>
            )}
          </div>

          <div className={styles.amountRow}>
            <span className={styles.amountLabel}>{t("payments.paid")}:</span>
            <span className={styles.amountValue}>
              {formatCurrency(summary.paidRentalPrice)} / {formatCurrency(summary.totalRentalPrice)}
            </span>
          </div>

          <div className={styles.progressTrack}>
            <div
              className={`${styles.progressBar} ${
                summary.isRentalPaidInFull
                  ? styles.full
                  : summary.paidRentalPrice > 0
                  ? styles.partial
                  : styles.empty
              } ${getPercentWidthClass(rentalPercent)}`}
            />
          </div>

          <div className={styles.cardFooter}>
            <span className={styles.remainingText}>
              {t("payments.remaining")}:{" "}
              <strong>{formatCurrency(summary.remainingRentalPrice)}</strong>
            </span>
            {canCollectRental && (
              <Button
                variant="outline"
                size="sm"
                className={styles.actionBtn}
                onClick={() => onOpenCollectModal("RENTAL_FEE")}
              >
                <PlusCircle className="w-3.5 h-3.5 mr-1 text-burgundy" />
                <span>{t("payments.collectRental")}</span>
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Lịch Sử Phiếu Thu / Chi */}
      <div className={styles.historySection}>
        <div className="flex items-center gap-1.5">
          <History className="w-4 h-4 text-stone-600" />
          <h5 className={styles.historyTitle}>{t("payments.history")}</h5>
        </div>

        {summary.payments && summary.payments.length > 0 ? (
          <div className={styles.tableWrapper}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th className={styles.th}>{t("payments.receiptCode")}</th>
                  <th className={styles.th}>{t("payments.method")}</th>
                  <th className={styles.th}>{t("payments.amount")}</th>
                  <th className={styles.th}>{t("payments.creator")}</th>
                  <th className={styles.th}>{t("payments.status")}</th>
                  <th className={styles.th}>{t("payments.time")}</th>
                  {isAdmin && <th className={styles.th}>{t("payments.actions")}</th>}
                </tr>
              </thead>
              <tbody>
                {summary.payments.map((p) => {
                  const isVoided = p.status === "VOID";
                  const canVoid =
                    isAdmin && !isVoided && (p.transactionType === "REFUND" || !isDeliveredOrDone);

                  return (
                    <tr key={p.id}>
                      <td className={`${styles.td} font-medium ${isVoided ? styles.voidedRow : ""}`}>
                        {p.paymentCode}
                      </td>
                      <td className={styles.td}>
                        <span className="font-semibold text-stone-700">
                          {t(`payments.types.${p.transactionType}`)}
                        </span>
                        <div className="text-xs text-stone-500">
                          {t(`payments.methods.${p.paymentMethod}`)}
                          {p.bankTransactionId ? ` (${p.bankTransactionId})` : ""}
                        </div>
                      </td>
                      <td className={`${styles.td} font-bold ${isVoided ? styles.voidedRow : "text-stone-900"}`}>
                        {formatCurrency(p.amount)}
                      </td>
                      <td className={styles.td}>
                        <span>{p.createdBy}</span>
                        {isVoided && p.voidedBy && (
                          <div className="text-xs text-red-600">
                            Hủy bởi: {p.voidedBy}
                          </div>
                        )}
                      </td>
                      <td className={styles.td}>
                        {isVoided ? (
                          <span className={styles.voidPill}>{t("payments.statuses.VOID")}</span>
                        ) : (
                          <span className={styles.validPill}>{t("payments.statuses.SUCCESS")}</span>
                        )}
                      </td>
                      <td className={styles.td}>
                        <span>{formatDate(p.createdAt)}</span>
                        {isVoided && p.voidReason && (
                          <div className="text-xs text-stone-400 italic">
                            "{p.voidReason}"
                          </div>
                        )}
                      </td>
                      {isAdmin && (
                        <td className={styles.td}>
                          {canVoid && (
                            <Button
                              variant="destructive"
                              size="sm"
                              className={styles.voidBtn}
                              onClick={() => onOpenVoidModal(p)}
                              title={t("payments.voidBtn")}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className={styles.emptyText}>{t("payments.noHistory")}</p>
        )}
      </div>
    </div>
  );
};
