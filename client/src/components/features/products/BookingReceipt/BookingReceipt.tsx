"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { useShopSettings } from "@/components/providers/ShopSettingsProvider";
import { formatDate, formatVnd } from "@/lib/format";
import { BookingResponse } from "@/types/booking";

export interface BookingReceiptProps {
  booking: BookingResponse;
}

const Row: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <div className="flex items-start justify-between gap-4">
    <dt className="text-ink-muted shrink-0">{label}</dt>
    <dd className="font-medium text-ink text-right break-words min-w-0">{children}</dd>
  </div>
);

/** Chi tiết đơn đặt thuê hiển thị cho khách. */
export const BookingReceipt: React.FC<BookingReceiptProps> = ({ booking }) => {
  const t = useTranslations("receipt");
  const { address } = useShopSettings();
  const discount = booking.discountAmount ?? 0;

  return (
    <div className="space-y-4 text-sm">
      <h2 className="text-sm font-semibold uppercase tracking-wider text-burgundy border-b border-line pb-2.5">
        {booking.comboName ? t("comboTitle", { name: booking.comboName }) : t("detailTitle")}
      </h2>
      <ul className="space-y-2">
        {booking.items.map((item) => (
          <li key={item.id} className="p-3 rounded-xl bg-ivory/60 border border-line">
            <p className="font-semibold text-ink">{item.productName}</p>
            <p className="text-xs text-ink-muted">
              {[item.variantSize, item.variantColor].filter(Boolean).join(" • ")}
            </p>
          </li>
        ))}
      </ul>
      <dl className="space-y-2">
        <Row label={t("customer")}>{booking.customerName}</Row>
        <Row label={t("phone")}>{booking.customerPhone}</Row>
        {booking.customerEmail && <Row label={t("email")}>{booking.customerEmail}</Row>}
        <Row label={t("period")}>
          {t("periodValue", {
            start: formatDate(booking.rentalStartDate),
            end: formatDate(booking.rentalEndDate),
            days: booking.durationDays,
          })}
        </Row>
        <Row label={t("delivery")}>
          {booking.deliveryMethod === "PICKUP_STORE"
            ? t("pickup", { address })
            : t("ship", { address: booking.deliveryAddress ?? "" })}
        </Row>
        {booking.note && <Row label={t("note")}>{booking.note}</Row>}
      </dl>
      <dl className="space-y-2 border-t border-line pt-3">
        {discount > 0 && (
          <>
            <Row label={t("originalRental")}>{formatVnd(booking.totalRentalPrice + discount)}</Row>
            <Row label={booking.couponCode ? t("couponDiscount", { code: booking.couponCode }) : t("studentDiscount")}>
              <span className="text-success">-{formatVnd(discount)}</span>
            </Row>
          </>
        )}
        <Row label={t("rental")}>{formatVnd(booking.totalRentalPrice)}</Row>
        <Row label={t("deposit")}>{formatVnd(booking.totalDepositPrice)}</Row>
        <Row label={t("total")}>
          <span className="text-burgundy font-bold text-base">{formatVnd(booking.totalAmount)}</span>
        </Row>
      </dl>
    </div>
  );
};
