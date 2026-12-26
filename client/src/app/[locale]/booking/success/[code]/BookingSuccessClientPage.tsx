"use client";

import * as React from "react";
import { useParams, useSearchParams } from "next/navigation";
import { AlertCircle, ArrowLeft, CheckCircle2, HelpCircle, Sparkles } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button, Footer, Header, Spinner } from "@/components/ui";
import { CopyButton } from "@/components/common/CopyButton";
import { CountdownTimer } from "@/components/common/CountdownTimer";
import { PaymentPanel } from "@/components/features/payment";
import { BookingReceipt } from "@/components/features/products/BookingReceipt";
import { useShopSettings } from "@/components/providers/ShopSettingsProvider";
import { Link } from "@/i18n/navigation";
import { getBookingByCode } from "@/lib/api/booking";
import { getApiErrorMessage } from "@/lib/api/http";
import { cn } from "@/lib/cn";
import { formatPhone } from "@/lib/format";
import { BookingResponse } from "@/types/booking";

const PAYMENT_REFRESH_MS = 4000;
const MAX_PAYMENT_REFRESHES = 5;
const CARD_CLASS = "rounded-2xl bg-white border border-line p-4 sm:p-6 shadow-card";

export function BookingSuccessClientPage() {
  const t = useTranslations("receipt");
  const params = useParams();
  const code = (params?.code as string) || "";
  const paymentResult = useSearchParams()?.get("payment");
  const { hotline } = useShopSettings();

  const [booking, setBooking] = React.useState<BookingResponse | null>(null);
  const [error, setError] = React.useState("");
  const [isHoldExpired, setIsHoldExpired] = React.useState(false);
  const [refreshCount, setRefreshCount] = React.useState(0);

  React.useEffect(() => {
    if (!code) return;
    let isActive = true;
    getBookingByCode(code)
      .then((data) => {
        if (!isActive) return;
        setBooking(data);
        setError("");
      })
      .catch((err: unknown) => {
        if (isActive) setError(getApiErrorMessage(err, t("loadError")));
      });
    return () => {
      isActive = false;
    };
  }, [code, refreshCount, t]);

  // VNPay báo kết quả cho máy chủ có thể chậm hơn lúc khách quay lại trang
  const isAwaitingPayment = paymentResult === "success" && booking?.status === "PENDING";
  React.useEffect(() => {
    if (!isAwaitingPayment || refreshCount >= MAX_PAYMENT_REFRESHES) return;
    const timer = setTimeout(() => setRefreshCount((count) => count + 1), PAYMENT_REFRESH_MS);
    return () => clearTimeout(timer);
  }, [isAwaitingPayment, refreshCount]);

  const isCancelled = booking?.status === "CANCELLED" || isHoldExpired;
  const isWaitingDeposit = booking?.status === "PENDING" && !isCancelled;

  return (
    <div className="min-h-screen flex flex-col bg-warm-white">
      <Header />
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-6 space-y-4">
        <Link
          href="/products"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-burgundy transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          {t("back")}
        </Link>

        {!booking && !error && (
          <div className={cn(CARD_CLASS, "text-center space-y-3")}>
            <Spinner label={t("loading")} />
            <p className="text-xs text-ink-muted">{t("loading")}</p>
          </div>
        )}

        {!booking && error && (
          <div className={cn(CARD_CLASS, "text-center space-y-4")}>
            <HelpCircle className="w-10 h-10 mx-auto text-danger" aria-hidden="true" />
            <h1 className="text-xl font-serif font-bold text-ink">{t("notFound")}</h1>
            <p role="alert" className="text-sm text-ink-muted">{error}</p>
            <Link href="/products" className="inline-block text-sm font-semibold text-burgundy hover:underline">
              {t("explore")}
            </Link>
          </div>
        )}

        {booking && (
          <>
            {paymentResult && (
              <div
                role="status"
                className={cn(
                  "rounded-xl border p-3 text-sm flex items-center gap-2",
                  paymentResult === "success"
                    ? "border-success/30 bg-success/10 text-success"
                    : "border-danger/30 bg-danger/10 text-danger"
                )}
              >
                {paymentResult === "success" ? (
                  <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                ) : (
                  <AlertCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
                )}
                {paymentResult === "success" ? t("paymentSuccess") : t("paymentFailed")}
              </div>
            )}

            <div className={cn(CARD_CLASS, "text-center space-y-3")}>
              <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-success/10 text-success text-xs font-semibold uppercase tracking-wider">
                <Sparkles className="w-3 h-3" aria-hidden="true" />
                {t("badge")}
              </div>
              <h1 className="font-serif text-xl sm:text-2xl font-bold text-ink">{t("title")}</h1>
              <p className="text-sm text-ink-muted max-w-lg mx-auto">{t("thanks")}</p>
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                <span className="text-xs text-ink-muted">{t("code")}</span>
                <span className="font-mono font-bold text-burgundy">{booking.bookingCode}</span>
                <CopyButton value={booking.bookingCode} label={t("copyCode")} />
                {isWaitingDeposit && booking.holdExpiresAt && (
                  <CountdownTimer
                    expiresAt={booking.holdExpiresAt}
                    variant="badge"
                    size="sm"
                    onExpire={() => setIsHoldExpired(true)}
                  />
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
              <div className={CARD_CLASS}>
                <BookingReceipt booking={booking} />
              </div>
              <div className={cn(CARD_CLASS, "space-y-4")}>
                <h2 className="text-sm font-semibold uppercase tracking-wider text-burgundy border-b border-line pb-2.5">
                  {t("paymentTitle")}
                </h2>
                {isCancelled && (
                  <div className="space-y-3 text-sm">
                    <p className="font-semibold text-danger">{t("expiredTitle")}</p>
                    <p className="text-ink-muted">{t("expiredDesc")}</p>
                    <Button href="/products" size="sm">{t("rebook")}</Button>
                  </div>
                )}
                {isWaitingDeposit && <PaymentPanel bookingCode={booking.bookingCode} />}
                {!isCancelled && !isWaitingDeposit && (
                  <p className="flex items-center gap-2 text-sm font-medium text-success">
                    <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                    {t("depositReceived")}
                  </p>
                )}
                {booking.isStudentDiscount && (
                  <p className="rounded-xl bg-ivory border border-gold/30 p-3 text-sm text-ink">
                    {t("bringStudentCard")}
                  </p>
                )}
                <p className="text-xs text-ink-muted border-t border-line pt-3">
                  {t("support")}{" "}
                  <a href={`tel:${hotline}`} className="font-semibold text-ink hover:text-burgundy">
                    {formatPhone(hotline)}
                  </a>
                </p>
              </div>
            </div>
          </>
        )}
      </main>
      <Footer />
    </div>
  );
}
