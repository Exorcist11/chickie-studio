import React, { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { ArrowDownLeft, Landmark, Banknote, AlertTriangle } from "lucide-react";
import { Modal } from "../../../../components/common/Modal";
import { Button } from "../../../../components/ui/Button";
import { CurrencyField } from "../../../../components/ui/CurrencyField";
import { Input } from "../../../../components/ui/Input";
import { TextArea } from "../../../../components/ui/TextArea";
import { PaymentMethod, RefundPaymentInput, DepositBalanceResponse } from "../../../../types/payment";
import styles from "./RefundDepositModal.module.scss";

export interface RefundDepositModalProps {
  open: boolean;
  bookingId: number;
  bookingCode: string;
  depositBalance?: DepositBalanceResponse | null;
  loading?: boolean;
  onClose: () => void;
  onConfirm: (data: RefundPaymentInput) => Promise<void>;
}

export const RefundDepositModal: React.FC<RefundDepositModalProps> = ({
  open,
  bookingId,
  bookingCode,
  depositBalance,
  loading = false,
  onClose,
  onConfirm,
}) => {
  const { t } = useTranslation();

  const maxAvailable = depositBalance?.netAvailableRefund ?? 0;

  const [deductionAmount, setDeductionAmount] = useState<number>(0);
  const [deductionReason, setDeductionReason] = useState<string>("");
  const [refundAmount, setRefundAmount] = useState<number>(0);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("CASH");
  const [bankName, setBankName] = useState<string>("");
  const [bankAccountNumber, setBankAccountNumber] = useState<string>("");
  const [bankAccountHolder, setBankAccountHolder] = useState<string>("");
  const [bankTransactionId, setBankTransactionId] = useState<string>("");
  const [note, setNote] = useState<string>("");

  const [refundError, setRefundError] = useState<string | null>(null);
  const [bankError, setBankError] = useState<string | null>(null);

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat("vi-VN", {
      style: "currency",
      currency: "VND",
    }).format(val);
  };

  useEffect(() => {
    if (open) {
      const avail = depositBalance?.netAvailableRefund ?? 0;
      const initialDamages = depositBalance?.totalDamages ?? 0;
      const initialDeduction = initialDamages > 0 ? Math.min(avail, initialDamages) : 0;
      setDeductionAmount(initialDeduction);
      if (initialDamages > 0) {
        setDeductionReason(t("refund.damageDeductionDefaultReason"));
      } else {
        setDeductionReason("");
      }

      const initialRefund =
        depositBalance?.suggestedRefundAmount !== undefined
          ? Math.max(0, depositBalance.suggestedRefundAmount)
          : Math.max(0, avail - initialDeduction);

      setRefundAmount(initialRefund);
      setPaymentMethod("CASH");
      setBankName("");
      setBankAccountNumber("");
      setBankAccountHolder(depositBalance?.customerName?.toUpperCase() ?? "");
      setBankTransactionId("");
      setNote("");
      setRefundError(null);
      setBankError(null);
    }
  }, [open, depositBalance, t]);

  const handleDeductionChange = (val: number) => {
    const safeDeduction = Math.max(0, val);
    setDeductionAmount(safeDeduction);
    const newRefund = Math.max(0, maxAvailable - safeDeduction);
    setRefundAmount(newRefund);
    validateRefund(newRefund);
  };

  const handleRefundAmountChange = (val: number) => {
    setRefundAmount(val);
    validateRefund(val);
  };

  const validateRefund = (amt: number) => {
    if (amt <= 0) {
      setRefundError(t("refund.errors.amountPositive"));
    } else if (amt > maxAvailable) {
      setRefundError(t("refund.errors.amountExceeds", { max: formatCurrency(maxAvailable) }));
    } else {
      setRefundError(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (refundAmount <= 0) {
      setRefundError(t("refund.errors.amountPositive"));
      return;
    }
    if (refundAmount > maxAvailable) {
      setRefundError(t("refund.errors.amountExceeds", { max: formatCurrency(maxAvailable) }));
      return;
    }

    if (paymentMethod === "BANK_TRANSFER") {
      if (!bankName.trim() || !bankAccountNumber.trim() || !bankAccountHolder.trim()) {
        setBankError(t("refund.errors.bankRequired"));
        return;
      }
    }
    setBankError(null);

    await onConfirm({
      bookingId,
      refundAmount,
      deductionAmount: deductionAmount > 0 ? deductionAmount : undefined,
      deductionReason: deductionAmount > 0 && deductionReason.trim() ? deductionReason.trim() : undefined,
      paymentMethod,
      bankName: paymentMethod === "BANK_TRANSFER" ? bankName.trim() : undefined,
      bankAccountNumber: paymentMethod === "BANK_TRANSFER" ? bankAccountNumber.trim() : undefined,
      bankAccountHolder: paymentMethod === "BANK_TRANSFER" ? bankAccountHolder.trim() : undefined,
      bankTransactionId: paymentMethod === "BANK_TRANSFER" && bankTransactionId.trim() ? bankTransactionId.trim() : undefined,
      note: note.trim() ? note.trim() : undefined,
    });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={
        <div className="flex items-center gap-2">
          <ArrowDownLeft className="w-5 h-5 text-emerald-600" />
          <span>
            {t("refund.title")} - {bookingCode}
          </span>
        </div>
      }
      maxWidth="md"
      footer={
        <div className={styles.modalFooter}>
          <Button variant="outline" onClick={onClose} disabled={loading}>
            {t("common.cancel")}
          </Button>
          <Button
            variant="primary"
            className={styles.confirmRefundBtn}
            onClick={handleSubmit}
            disabled={loading || !!refundError || refundAmount <= 0}
          >
            {loading ? t("common.processing") : t("refund.confirmRefundBtn")}
          </Button>
        </div>
      }
    >
      <form onSubmit={handleSubmit} className={styles.modalBody}>
        {/* Khối tóm tắt số dư cọc */}
        <div className={styles.summaryBox}>
          <div className={styles.summaryRow}>
            <span>{t("refund.customerInfo")}:</span>
            <strong className="text-stone-800">
              {depositBalance?.customerName ?? "Khách hàng"}
              {depositBalance?.customerPhone ? ` (${depositBalance.customerPhone})` : ""}
            </strong>
          </div>
          <div className={styles.summaryRow}>
            <span>{t("refund.depositOriginal")}:</span>
            <span>{formatCurrency(depositBalance?.totalDepositCollected ?? 0)}</span>
          </div>
          {(depositBalance?.totalPreviousRefunded ?? 0) > 0 && (
            <div className={styles.summaryRow}>
              <span>{t("refund.previouslyRefunded")}:</span>
              <span className="text-stone-500">
                - {formatCurrency(depositBalance?.totalPreviousRefunded ?? 0)}
              </span>
            </div>
          )}
          <div className={styles.summaryRow}>
            <span>{t("refund.availableDeposit")}:</span>
            <strong className="text-stone-900">{formatCurrency(maxAvailable)}</strong>
          </div>
          {deductionAmount > 0 && (
            <div className={styles.summaryRow}>
              <span>{t("refund.deductionAmount")}:</span>
              <span className={styles.deductionText}>- {formatCurrency(deductionAmount)}</span>
            </div>
          )}
          <div className={styles.summaryRowHighlight}>
            <span>{t("refund.netRefundAmount")}:</span>
            <span>{formatCurrency(refundAmount)}</span>
          </div>
        </div>

        {/* Cảnh báo phụ phí hư hại vượt cọc */}
        {depositBalance?.totalDamages && depositBalance.totalDamages > maxAvailable && (
          <div className="flex items-start gap-2 p-3 bg-amber-50 border border-amber-200 rounded-md text-xs text-amber-900">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold mb-0.5">
                {t("refund.damageExcessWarning", {
                  damageTotal: formatCurrency(depositBalance.totalDamages),
                  depositMax: formatCurrency(maxAvailable),
                  excessAmount: formatCurrency(depositBalance.totalDamages - maxAvailable),
                })}
              </p>
            </div>
          </div>
        )}

        {/* Khấu trừ hư hại / phụ phí */}
        <div className={styles.fieldGroup}>
          <CurrencyField
            label={t("refund.deductionAmount")}
            value={deductionAmount}
            onChange={handleDeductionChange}
            min={0}
            max={maxAvailable}
          />
        </div>

        {/* Lý do khấu trừ (hiện khi có khấu trừ) */}
        {deductionAmount > 0 && (
          <div className={styles.fieldGroup}>
            <label className={styles.fieldLabel}>
              {t("refund.deductionReason")}
              <span className={styles.requiredStar}>*</span>
            </label>
            <Input
              value={deductionReason}
              onChange={(e) => setDeductionReason(e.target.value)}
              placeholder={t("refund.deductionPlaceholder")}
              required
            />
          </div>
        )}

        {/* Số tiền thực hoàn */}
        <div className={styles.fieldGroup}>
          <CurrencyField
            label={t("refund.netRefundAmount")}
            value={refundAmount}
            onChange={handleRefundAmountChange}
            error={refundError}
            min={0}
            max={maxAvailable}
          />
        </div>

        {/* Hình thức hoàn tiền */}
        <div className={styles.fieldGroup}>
          <label className={styles.fieldLabel}>{t("refund.refundMethod")}</label>
          <div className={styles.methodSelector}>
            <label className={styles.methodOption}>
              <input
                type="radio"
                name="refundMethod"
                value="CASH"
                checked={paymentMethod === "CASH"}
                onChange={() => {
                  setPaymentMethod("CASH");
                  setBankError(null);
                }}
              />
              <Banknote className="w-4 h-4 text-emerald-600 inline mr-1" />
              <span>{t("payments.methods.CASH")}</span>
            </label>
            <label className={styles.methodOption}>
              <input
                type="radio"
                name="refundMethod"
                value="BANK_TRANSFER"
                checked={paymentMethod === "BANK_TRANSFER"}
                onChange={() => setPaymentMethod("BANK_TRANSFER")}
              />
              <Landmark className="w-4 h-4 text-burgundy inline mr-1" />
              <span>{t("payments.methods.BANK_TRANSFER")}</span>
            </label>
          </div>
        </div>

        {/* Thông tin tài khoản ngân hàng thụ hưởng nếu chọn BANK_TRANSFER */}
        {paymentMethod === "BANK_TRANSFER" && (
          <>
            <div className={styles.bankGrid}>
              <div className={styles.fieldGroup}>
                <label className={styles.fieldLabel}>
                  {t("refund.bankName")}
                  <span className={styles.requiredStar}>*</span>
                </label>
                <Input
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  placeholder={t("refund.bankNamePlaceholder")}
                  required
                />
              </div>
              <div className={styles.fieldGroup}>
                <label className={styles.fieldLabel}>
                  {t("refund.accountNumber")}
                  <span className={styles.requiredStar}>*</span>
                </label>
                <Input
                  value={bankAccountNumber}
                  onChange={(e) => setBankAccountNumber(e.target.value)}
                  placeholder={t("refund.accountNumberPlaceholder")}
                  required
                />
              </div>
            </div>

            <div className={styles.fieldGroup}>
              <label className={styles.fieldLabel}>
                {t("refund.accountHolder")}
                <span className={styles.requiredStar}>*</span>
              </label>
              <Input
                value={bankAccountHolder}
                onChange={(e) => setBankAccountHolder(e.target.value)}
                placeholder={t("refund.accountHolderPlaceholder")}
                required
              />
            </div>

            <div className={styles.fieldGroup}>
              <label className={styles.fieldLabel}>{t("refund.bankTxLabel")}</label>
              <Input
                value={bankTransactionId}
                onChange={(e) => setBankTransactionId(e.target.value)}
                placeholder={t("refund.bankTxPlaceholder")}
              />
            </div>

            {bankError && (
              <p className="text-xs text-red-600 font-medium">{bankError}</p>
            )}
          </>
        )}

        {/* Ghi chú nội bộ */}
        <div className={styles.fieldGroup}>
          <label className={styles.fieldLabel}>{t("refund.note")}</label>
          <TextArea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={t("refund.notePlaceholder")}
            rows={2}
          />
        </div>
      </form>
    </Modal>
  );
};
