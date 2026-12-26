"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { AlertCircle, CheckCircle2, ExternalLink, Mail, X } from "lucide-react";
import { Button } from "@/components/ui";
import { CopyButton } from "@/components/common/CopyButton";
import { PaymentPanel } from "@/components/features/payment";
import { useShopSettings } from "@/components/providers/ShopSettingsProvider";
import { CountdownTimer } from "@/components/common/CountdownTimer";
import { BookingResponse } from "@/types/booking";
import { BusinessPillar, getPillarConfig } from "../product-pillar.config";

export interface BookingSuccessModalProps {
  isOpen: boolean;
  onClose: () => void;
  booking: BookingResponse | null;
  productName?: string;
  pillar?: BusinessPillar;
}

export const BookingSuccessModal: React.FC<BookingSuccessModalProps> = ({
  isOpen,
  onClose,
  booking,
  productName,
  pillar = "COSTUME",
}) => {
  const t = useTranslations("bookingSuccess");
  const tHold = useTranslations("hold");
  const tUi = useTranslations("ui");
  const tPillar = useTranslations("pillar");
  const router = useRouter();
  const { address } = useShopSettings();
  const [isHoldExpired, setIsHoldExpired] = React.useState<boolean>(false);

  React.useEffect(() => {
    setIsHoldExpired(booking?.status === "CANCELLED");
  }, [booking?.status]);

  const activePillar = pillar || "COSTUME";
  const pillarConfig = getPillarConfig(activePillar, tPillar).booking;

  // Handle escape key
  React.useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !booking) return null;

  const handleViewReceipt = () => {
    onClose();
    router.push(`/booking/success/${booking.bookingCode}`);
  };

  const displayProductName =
    productName || booking.items?.[0]?.productName || t("defaultProduct");
  const displayCustomer = `${booking.customerName || ""} - ${booking.customerPhone || ""}`.trim();
  const displayDates = t("dateRange", {
    start: booking.rentalStartDate,
    end: booking.rentalEndDate,
    days: booking.durationDays || 1,
    unit: pillarConfig.durationUnitLabel,
  });
  const displayDelivery =
    booking.deliveryMethod === "SHIP_TO_ADDRESS"
      ? booking.deliveryAddress
        ? t("deliveryTo", { address: booking.deliveryAddress })
        : t("delivery")
      : t("pickup", { address });
  const displayDeposit = new Intl.NumberFormat("vi-VN").format(booking.totalDepositPrice || 0);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="success-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-xl sm:max-w-2xl rounded-2xl bg-white p-4 sm:p-5 sm:px-6 shadow-2xl border border-line space-y-3.5 my-auto max-h-[92vh] overflow-y-auto">
        <button
          type="button"
          aria-label={tUi("closeDialog")}
          onClick={onClose}
          className="absolute top-3.5 right-3.5 text-ink-muted hover:text-ink p-1.5 rounded-full hover:bg-ivory transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header Icon & Title */}
        <div className="text-center space-y-1.5">
          <div className="w-11 h-11 mx-auto rounded-full bg-success/10 text-success flex items-center justify-center">
            <CheckCircle2 className="w-6 h-6 text-success" />
          </div>

          <div className="space-y-0.5">
            <h3
              id="success-modal-title"
              className="font-serif text-lg sm:text-xl font-bold text-ink"
            >
              {pillarConfig.successModalTitle}
            </h3>
            <p className="text-xs text-ink-muted">
              {pillarConfig.successModalSubtitle}
            </p>
          </div>

          {/* Booking Code Banner */}
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-burgundy/10 border border-burgundy/20 text-burgundy text-xs font-semibold">
            <span>{t("code")}</span>
            <span className="font-mono text-sm tracking-wide font-bold">
              {booking.bookingCode}
            </span>
            <CopyButton value={booking.bookingCode} label={t("copyCode")} />
          </div>
        </div>

        {/* Summary Details */}
        <div className="rounded-xl bg-ivory/60 border border-line p-3 space-y-1.5 text-xs">
          <div className="flex justify-between items-center py-0.5 border-b border-line/40">
            <span className="text-ink-muted">{t("product")}</span>
            <span className="font-semibold text-ink text-right max-w-[340px] truncate">
              {displayProductName}
            </span>
          </div>
          <div className="flex justify-between items-center py-0.5 border-b border-line/40">
            <span className="text-ink-muted">{t("customer")}</span>
            <span className="font-medium text-ink">
              {displayCustomer}
            </span>
          </div>
          {booking.customerEmail && (
            <div className="flex justify-between items-center py-0.5 border-b border-line/40">
              <span className="text-ink-muted">{t("email")}</span>
              <span className="font-medium text-ink truncate max-w-[260px]">
                {booking.customerEmail}
              </span>
            </div>
          )}
          <div className="flex justify-between items-center py-0.5 border-b border-line/40">
            <span className="text-ink-muted">{t("dates")}</span>
            <span className="font-medium text-ink">
              {displayDates}
            </span>
          </div>
          <div className="flex justify-between items-center py-0.5 border-b border-line/40">
            <span className="text-ink-muted">{t("method")}</span>
            <span className="font-medium text-ink">
              {displayDelivery}
            </span>
          </div>
          <div className="flex justify-between items-center pt-1 font-semibold text-xs sm:text-sm">
            <span className="text-ink">{t("deposit")}</span>
            <span className="text-burgundy font-bold">
              {displayDeposit}đ
            </span>
          </div>
        </div>

        {/* Countdown Timer or Expired Notice */}
        {booking.holdExpiresAt && booking.status === "PENDING" && !isHoldExpired && (
          <CountdownTimer
            expiresAt={booking.holdExpiresAt}
            onExpire={() => setIsHoldExpired(true)}
            variant="default"
            size="sm"
            className="w-full"
          />
        )}

        {isHoldExpired && (
          <div className="rounded-xl border border-rose-200 bg-rose-50/90 p-3 text-xs text-rose-800 space-y-1">
            <div className="flex items-center gap-1.5 font-bold text-rose-900">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{tHold("expiredTitle")}</span>
            </div>
            <p className="text-[11px] text-rose-700">
              {tHold("expiredDescription")}
            </p>
          </div>
        )}

        {booking.status === "PENDING" && !isHoldExpired && (
          <PaymentPanel bookingCode={booking.bookingCode} />
        )}

        {/* Email Notification Notice Banner */}
        {booking.customerEmail && (
          <div className="p-2.5 rounded-xl bg-ivory/90 border border-gold/40 flex items-start gap-2.5 text-xs text-ink-muted">
            <Mail className="w-4 h-4 text-burgundy shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <span className="font-semibold text-ink block">{t("emailSentTitle")}</span>
              <span>
                {t("emailSentDesc", { email: booking.customerEmail })}
              </span>
            </div>
          </div>
        )}

        {/* Actions: 2 buttons có cùng chiều dài và icon cùng 1 hàng */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 w-full">
          <Button
            type="button"
            variant="secondary"
            size="md"
            onClick={onClose}
            className="w-full justify-center"
          >
            {t("close")}
          </Button>
          {isHoldExpired ? (
            <Button
              type="button"
              variant="primary"
              size="md"
              onClick={() => {
                onClose();
                router.push("/products");
              }}
              className="w-full justify-center whitespace-nowrap"
            >
              {t("rebook")}
            </Button>
          ) : (
            <Button
              type="button"
              variant="primary"
              size="md"
              onClick={handleViewReceipt}
              rightIcon={<ExternalLink className="w-4 h-4 shrink-0" />}
              className="w-full justify-center whitespace-nowrap"
            >
              {t("viewReceipt")}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};
