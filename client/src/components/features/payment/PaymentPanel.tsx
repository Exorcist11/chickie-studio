"use client";

import * as React from "react";
import Image from "next/image";
import { CreditCard, Download, Maximize2, QrCode } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button, Modal, Spinner } from "@/components/ui";
import { CopyButton } from "@/components/common/CopyButton";
import { useShopSettings } from "@/components/providers/ShopSettingsProvider";
import { cn } from "@/lib/cn";
import { formatPhone, formatVnd } from "@/lib/format";
import { usePayment } from "./usePayment";

export interface PaymentPanelProps {
  bookingCode: string;
  className?: string;
}

/** Chuyển khoản VietQR và VNPay cho đơn đang chờ cọc; dùng chung ở mọi màn hình có thanh toán. */
export const PaymentPanel: React.FC<PaymentPanelProps> = ({ bookingCode, className }) => {
  const t = useTranslations("payment");
  const { hotline, vnpayEnabled } = useShopSettings();
  const { qr, isLoading, message, isRedirecting, vnpayError, payWithVnpay } =
    usePayment(bookingCode, true);
  const [isZoomed, setIsZoomed] = React.useState(false);

  if (isLoading) {
    return (
      <div className={cn("flex justify-center py-10", className)}>
        <Spinner />
      </div>
    );
  }

  const paymentType = qr?.paymentType ?? "DEPOSIT";
  const details = qr
    ? [
        { label: t("bank"), value: qr.bankName },
        { label: t("accountName"), value: qr.accountName },
        { label: t("accountNumber"), value: qr.accountNumber, copy: t("copyAccount") },
        { label: t("memo"), value: qr.memo, copy: t("copyMemo") },
      ]
    : [];

  return (
    <div className={cn("space-y-3", className)} data-testid="payment-panel">
      {qr ? (
        <div className="rounded-xl bg-ivory/70 border border-burgundy/20 p-4 space-y-3">
          <p className="text-sm text-ink">
            {paymentType === "DEPOSIT" ? t("depositAmount") : t("rentalAmount")}{" "}
            <strong className="text-burgundy text-base">{formatVnd(qr.amount)}</strong>
          </p>
          <div className="space-y-4">
            <div className="flex flex-col items-center gap-2">
              <button
                type="button"
                onClick={() => setIsZoomed(true)}
                aria-label={t("zoom")}
                className="relative p-1.5 bg-white rounded-xl border border-line hover:border-burgundy/40 transition-colors"
              >
                <Image
                  src={qr.qrImageUrl}
                  alt={t("qrAlt")}
                  width={160}
                  height={160}
                  className="w-36 h-36 object-contain rounded-lg"
                  unoptimized
                />
                <Maximize2 className="absolute bottom-2 right-2 w-4 h-4 text-burgundy" aria-hidden="true" />
              </button>
              <span className="text-xs text-ink-muted text-center">{t("scanHint")}</span>
            </div>
            <dl className="space-y-2 text-sm min-w-0">
              {details.map(({ label, value, copy }) => (
                <div key={label}>
                  <dt className="text-xs text-ink-muted">{label}</dt>
                  <dd className="flex items-center justify-between gap-2 font-semibold text-ink">
                    <span className="break-words min-w-0">{value}</span>
                    {copy && <CopyButton value={value} label={copy} />}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
          <p className="text-xs text-ink-muted">{t("memoHint")}</p>
        </div>
      ) : (
        <div role="alert" className="rounded-xl bg-ivory border border-line p-4 text-sm text-ink space-y-1">
          <p>{message}</p>
          <a href={`tel:${hotline}`} className="font-semibold text-burgundy hover:underline">
            {t("callShop", { hotline: formatPhone(hotline) })}
          </a>
        </div>
      )}

      {vnpayEnabled && (
        <Button
          type="button"
          variant="secondary"
          className="w-full"
          isLoading={isRedirecting}
          leftIcon={<CreditCard className="w-4 h-4" />}
          onClick={() => payWithVnpay(paymentType)}
        >
          {t("payVnpay")}
        </Button>
      )}
      {vnpayError && (
        <p role="alert" className="text-xs text-danger">
          {vnpayError}
        </p>
      )}

      {qr && (
        <Modal isOpen={isZoomed} onClose={() => setIsZoomed(false)} title={t("zoomTitle")} size="sm">
          <div className="flex flex-col items-center gap-4">
            <Image
              src={qr.qrImageUrl}
              alt={t("qrAltLarge")}
              width={320}
              height={320}
              className="w-72 h-72 object-contain"
              unoptimized
            />
            <a
              href={qr.qrImageUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-sm font-medium text-burgundy hover:underline"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              {t("download")}
            </a>
          </div>
        </Modal>
      )}
      <p className="flex items-center gap-1.5 text-xs text-ink-muted">
        <QrCode className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        {t("confirmNote")}
      </p>
    </div>
  );
};
