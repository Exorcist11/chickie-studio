import React from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { ErrorState } from "../../../../components/common/ErrorState";
import { Modal } from "../../../../components/common/Modal";
import { Spinner } from "../../../../components/ui/Spinner";
import { bookingKeys } from "../../../../hooks/queries/bookingKeys";
import { bookingService } from "../../../../services/booking.service";
import { formatCurrency } from "../../../../utils/format";

export interface VietQrModalProps {
  bookingId: number;
  onClose: () => void;
}

export const VietQrModal: React.FC<VietQrModalProps> = ({ bookingId, onClose }) => {
  const { t } = useTranslation();
  const { data, error, refetch } = useQuery({
    queryKey: bookingKeys.vietQr(bookingId),
    queryFn: () => bookingService.getVietQr(bookingId),
    retry: false,
  });

  return (
    <Modal open onClose={onClose} title={t("orders.vietQr.title")} maxWidth="md">
      {error && <ErrorState description={error.message} onRetry={() => refetch()} />}
      {!data && !error && <Spinner />}
      {data && (
        <div className="space-y-4 text-center">
          <img src={data.qrImageUrl} alt={t("orders.vietQr.imageAlt", { code: data.bookingCode })} className="mx-auto w-full max-w-xs" />
          <p className="text-2xl font-semibold text-burgundy">{formatCurrency(data.amount)}</p>
          <p className="text-sm text-ink-muted">{t(`orders.vietQr.types.${data.paymentType}`)}</p>
          <dl className="grid grid-cols-2 gap-2 text-left text-sm">
            <dt className="text-ink-muted">{t("orders.vietQr.bank")}</dt>
            <dd>{data.bankName}</dd>
            <dt className="text-ink-muted">{t("orders.vietQr.accountNumber")}</dt>
            <dd>{data.accountNumber}</dd>
            <dt className="text-ink-muted">{t("orders.vietQr.accountName")}</dt>
            <dd>{data.accountName}</dd>
            <dt className="text-ink-muted">{t("orders.vietQr.memo")}</dt>
            <dd className="font-semibold">{data.memo}</dd>
          </dl>
          <p className="text-xs text-ink-muted">{t("orders.vietQr.note")}</p>
        </div>
      )}
    </Modal>
  );
};
