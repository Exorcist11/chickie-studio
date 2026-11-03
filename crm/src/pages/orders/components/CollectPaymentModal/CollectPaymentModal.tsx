import React, { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { DollarSign, Landmark, Banknote, ShieldAlert } from "lucide-react";
import { Modal } from "../../../../components/common/Modal";
import { Button } from "../../../../components/ui/Button";
import { CurrencyField } from "../../../../components/ui/CurrencyField";
import { Input } from "../../../../components/ui/Input";
import { TextArea } from "../../../../components/ui/TextArea";
import { TransactionType, PaymentMethod, CollectPaymentInput } from "../../../../types/payment";
import styles from "./CollectPaymentModal.module.scss";

export interface CollectPaymentModalProps {
  open: boolean;
  bookingId: number;
  bookingCode: string;
  initialType?: TransactionType;
  remainingDeposit: number;
  remainingRental: number;
  loading?: boolean;
  onClose: () => void;
  onConfirm: (data: CollectPaymentInput) => Promise<void>;
}

export const CollectPaymentModal: React.FC<CollectPaymentModalProps> = ({
  open,
  bookingId,
  bookingCode,
  initialType = "DEPOSIT",
  remainingDeposit,
  remainingRental,
  loading = false,
  onClose,
  onConfirm,
}) => {
  const { t } = useTranslation();
  const [transactionType, setTransactionType] = useState<TransactionType>(initialType);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("CASH");
  const [amount, setAmount] = useState<number>(0);
  const [bankTransactionId, setBankTransactionId] = useState<string>("");
  const [note, setNote] = useState<string>("");
  const [amountError, setAmountError] = useState<string | null>(null);

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat("vi-VN", {
      style: "currency",
      currency: "VND",
    }).format(val);
  };

  const maxAllowed = transactionType === "DEPOSIT" ? remainingDeposit : remainingRental;

  useEffect(() => {
    if (open) {
      const type = initialType;
      setTransactionType(type);
      setPaymentMethod("CASH");
      const defaultAmount = type === "DEPOSIT" ? remainingDeposit : remainingRental;
      setAmount(defaultAmount > 0 ? defaultAmount : 0);
      setBankTransactionId("");
      setNote("");
      setAmountError(null);
    }
  }, [open, initialType, remainingDeposit, remainingRental]);

  const handleTypeChange = (newType: TransactionType) => {
    setTransactionType(newType);
    const newMax = newType === "DEPOSIT" ? remainingDeposit : remainingRental;
    setAmount(newMax > 0 ? newMax : 0);
    setAmountError(null);
  };

  const handleAmountChange = (newAmount: number) => {
    setAmount(newAmount);
    if (newAmount <= 0) {
      setAmountError(t("payments.errors.amountPositive"));
    } else if (newAmount > maxAllowed) {
      setAmountError(
        t("payments.errors.amountExceeds", { max: formatCurrency(maxAllowed) })
      );
    } else {
      setAmountError(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (amount <= 0) {
      setAmountError(t("payments.errors.amountPositive"));
      return;
    }
    if (amount > maxAllowed) {
      setAmountError(
        t("payments.errors.amountExceeds", { max: formatCurrency(maxAllowed) })
      );
      return;
    }

    await onConfirm({
      bookingId,
      transactionType,
      paymentMethod,
      amount,
      bankTransactionId: paymentMethod === "BANK_TRANSFER" ? bankTransactionId : undefined,
      note: note.trim() ? note.trim() : undefined,
    });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={
        <div className="flex items-center gap-2">
          <DollarSign className="w-5 h-5 text-burgundy" />
          <span>
            {t("payments.collectPayment")} - {bookingCode}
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
            onClick={handleSubmit}
            disabled={loading || !!amountError || amount <= 0}
          >
            {loading ? t("common.processing") : t("common.confirm")}
          </Button>
        </div>
      }
    >
      <form onSubmit={handleSubmit} className={styles.modalBody}>
        {/* Selector Loại giao dịch */}
        <div className={styles.fieldGroup}>
          <label className={styles.fieldLabel}>{t("payments.method")}</label>
          <div className={styles.typeSelector}>
            <button
              type="button"
              className={`${styles.typeBtn} ${transactionType === "DEPOSIT" ? styles.active : ""}`}
              onClick={() => handleTypeChange("DEPOSIT")}
            >
              <span className={styles.typeLabel}>{t("payments.types.DEPOSIT")}</span>
              <span className={styles.typeRemaining}>
                {t("payments.remaining")}: {formatCurrency(remainingDeposit)}
              </span>
            </button>
            <button
              type="button"
              className={`${styles.typeBtn} ${transactionType === "RENTAL_FEE" ? styles.active : ""}`}
              onClick={() => handleTypeChange("RENTAL_FEE")}
            >
              <span className={styles.typeLabel}>{t("payments.types.RENTAL_FEE")}</span>
              <span className={styles.typeRemaining}>
                {t("payments.remaining")}: {formatCurrency(remainingRental)}
              </span>
            </button>
          </div>
        </div>

        {/* Phương thức thanh toán */}
        <div className={styles.fieldGroup}>
          <label className={styles.fieldLabel}>{t("payments.method")}</label>
          <div className={styles.methodSelector}>
            <label className={styles.methodOption}>
              <input
                type="radio"
                name="paymentMethod"
                value="CASH"
                checked={paymentMethod === "CASH"}
                onChange={() => setPaymentMethod("CASH")}
              />
              <Banknote className="w-4 h-4 text-emerald-600 inline mr-1" />
              <span>{t("payments.methods.CASH")}</span>
            </label>
            <label className={styles.methodOption}>
              <input
                type="radio"
                name="paymentMethod"
                value="BANK_TRANSFER"
                checked={paymentMethod === "BANK_TRANSFER"}
                onChange={() => setPaymentMethod("BANK_TRANSFER")}
              />
              <Landmark className="w-4 h-4 text-burgundy inline mr-1" />
              <span>{t("payments.methods.BANK_TRANSFER")}</span>
            </label>
          </div>
        </div>

        {/* Số tiền cần thu */}
        <div className={styles.fieldGroup}>
          <CurrencyField
            label={t("payments.amountLabel")}
            value={amount}
            onChange={handleAmountChange}
            error={amountError}
            min={0}
            max={maxAllowed}
            quickPresets={maxAllowed > 0 ? [Math.round(maxAllowed * 0.5), maxAllowed] : undefined}
          />
        </div>

        {/* Mã giao dịch ngân hàng nếu chọn BANK_TRANSFER */}
        {paymentMethod === "BANK_TRANSFER" && (
          <div className={styles.fieldGroup}>
            <label className={styles.fieldLabel}>{t("payments.bankTxLabel")}</label>
            <Input
              value={bankTransactionId}
              onChange={(e) => setBankTransactionId(e.target.value)}
              placeholder={t("payments.bankTxPlaceholder")}
            />
          </div>
        )}

        {/* Ghi chú */}
        <div className={styles.fieldGroup}>
          <label className={styles.fieldLabel}>{t("payments.noteLabel")}</label>
          <TextArea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={t("payments.notePlaceholder")}
            rows={2}
          />
        </div>
      </form>
    </Modal>
  );
};
