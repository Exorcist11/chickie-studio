import React, { useState } from "react";
import { Download, QrCode } from "lucide-react";
import { useTranslation } from "react-i18next";
import { ConfirmModal } from "../../../../components/common/ConfirmModal";
import { Badge } from "../../../../components/ui/Badge";
import { Button } from "../../../../components/ui/Button";
import { bookingKeys } from "../../../../hooks/queries/bookingKeys";
import { paymentKeys } from "../../../../hooks/queries/paymentKeys";
import { useApiMutation } from "../../../../hooks/useApiMutation";
import { bookingService } from "../../../../services/booking.service";
import { BookingResponse } from "../../../../types/booking";
import { formatCurrency } from "../../../../utils/format";
import { saveFile } from "../../../../utils/saveFile";
import { VietQrModal } from "../VietQrModal";

const CLOSED_STATUSES = ["COMPLETED", "CANCELLED"];

/** Cảnh báo, ưu đãi và thao tác nhanh của đơn thuê. */
export const BookingHighlights: React.FC<{ booking: BookingResponse }> = ({ booking }) => {
  const { t } = useTranslation();
  const [isRevoking, setIsRevoking] = useState(false);
  const [isQrOpen, setIsQrOpen] = useState(false);
  const isOpenBooking = !CLOSED_STATUSES.includes(booking.status);

  const revokeMutation = useApiMutation({
    mutationFn: () => bookingService.revokeStudentDiscount(booking.id),
    successMessage: t("orders.discount.revokeSuccess"),
    invalidateKeys: [bookingKeys.all, paymentKeys.all],
    onSuccess: () => setIsRevoking(false),
  });
  const packingMutation = useApiMutation({
    mutationFn: () => bookingService.downloadPackingList(booking.id),
    onSuccess: (blob) => saveFile(blob, `danh-sach-dong-goi-${booking.bookingCode}.xlsx`),
  });

  return (
    <div className="space-y-3">
      {booking.isBlacklisted && (
        <div role="alert" className="rounded-lg border border-danger/40 bg-red-50 p-3 text-sm text-danger">
          <strong>{t("orders.blacklistWarning")}</strong> {booking.blacklistReason}
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2">
        {booking.isGroupOrder && <Badge variant="accent">{t("orders.group.badge", { name: booking.groupName })}</Badge>}
        {booking.comboName && <Badge variant="accent">{booking.comboName}</Badge>}
        {booking.couponCode && <Badge variant="success">{t("orders.discount.coupon", { code: booking.couponCode })}</Badge>}
        {booking.isStudentDiscount && <Badge variant="warning">{t("orders.discount.student")}</Badge>}
        {Boolean(booking.discountAmount) && (
          <span className="text-sm text-ink-muted">{t("orders.discount.amount", { amount: formatCurrency(booking.discountAmount) })}</span>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {isOpenBooking && (
          <Button size="sm" variant="secondary" leftIcon={<QrCode className="h-4 w-4" />} onClick={() => setIsQrOpen(true)}>
            {t("orders.vietQr.action")}
          </Button>
        )}
        {booking.isGroupOrder && (
          <Button size="sm" variant="secondary" leftIcon={<Download className="h-4 w-4" />} isLoading={packingMutation.isPending} onClick={() => packingMutation.mutate()}>
            {t("orders.group.packingList")}
          </Button>
        )}
        {booking.studentCardImageUrl && (
          <a href={booking.studentCardImageUrl} target="_blank" rel="noreferrer" className="text-sm text-burgundy underline">
            {t("orders.discount.viewStudentCard")}
          </a>
        )}
        {booking.isStudentDiscount && isOpenBooking && (
          <Button size="sm" variant="ghost" className="text-danger" onClick={() => setIsRevoking(true)}>
            {t("orders.discount.revoke")}
          </Button>
        )}
      </div>
      <ConfirmModal
        open={isRevoking}
        title={t("orders.discount.revoke")}
        content={t("orders.discount.revokeContent", { amount: formatCurrency(booking.discountAmount) })}
        isDestructive
        confirmLoading={revokeMutation.isPending}
        onCancel={() => setIsRevoking(false)}
        onConfirm={() => revokeMutation.mutate()}
      />
      {isQrOpen && <VietQrModal bookingId={booking.id} onClose={() => setIsQrOpen(false)} />}
    </div>
  );
};
