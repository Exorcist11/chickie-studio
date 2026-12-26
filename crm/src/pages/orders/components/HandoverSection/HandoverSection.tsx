import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ClipboardCheck } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Badge } from "../../../../components/ui/Badge";
import { Button } from "../../../../components/ui/Button";
import { bookingKeys } from "../../../../hooks/queries/bookingKeys";
import { bookingService } from "../../../../services/booking.service";
import { BookingResponse, BookingStatus, HandoverType } from "../../../../types/booking";
import { formatDateTime } from "../../../../utils/format";
import { HandoverModal } from "../HandoverModal";

const NEXT_HANDOVER: Partial<Record<BookingStatus, HandoverType>> = {
  DEPOSITED: "DELIVERY",
  DELIVERED: "RETURN",
  OVERDUE: "RETURN",
};

/** Biên bản bàn giao và nhận trả đồ của đơn (BOK-009). */
export const HandoverSection: React.FC<{ booking: BookingResponse }> = ({ booking }) => {
  const { t } = useTranslation();
  const [creatingType, setCreatingType] = useState<HandoverType>();
  const { data: handovers = [] } = useQuery({
    queryKey: bookingKeys.handovers(booking.id),
    queryFn: () => bookingService.getHandovers(booking.id),
  });
  const nextType = NEXT_HANDOVER[booking.status];

  return (
    <section className="space-y-3 rounded-lg border border-line p-4" aria-label={t("orders.handover.title")}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="flex items-center gap-2 font-semibold text-ink">
          <ClipboardCheck className="h-4 w-4 text-burgundy" />
          {t("orders.handover.title")}
        </h4>
        {nextType && (
          <Button size="sm" onClick={() => setCreatingType(nextType)}>
            {t(`orders.handover.create.${nextType}`)}
          </Button>
        )}
      </div>
      {handovers.length === 0 && <p className="text-sm text-ink-muted">{t("orders.handover.empty")}</p>}
      {handovers.map((handover) => (
        <article key={handover.id} className="space-y-2 border-t border-line pt-3 text-sm">
          <div className="flex flex-wrap items-center gap-2">
            <strong>BB-{handover.id}</strong>
            <span>{t(`orders.handover.types.${handover.type}`)}</span>
            <span className="text-xs text-ink-muted">
              {formatDateTime(handover.createdAt)} · {handover.createdBy}
            </span>
            <Badge variant={handover.customerConfirmedAt ? "success" : "warning"}>
              {t(handover.customerConfirmedAt ? "orders.handover.confirmed" : "orders.handover.unconfirmed")}
            </Badge>
          </div>
          {handover.staffNote && <p>{handover.staffNote}</p>}
          <div className="flex flex-wrap gap-2">
            {handover.evidenceImages.map((image) => (
              <a key={image} href={image} target="_blank" rel="noreferrer">
                <img src={image} alt={t("orders.handover.evidenceImages")} className="h-16 w-16 rounded object-cover" />
              </a>
            ))}
            {handover.customerSignatureUrl && (
              <img src={handover.customerSignatureUrl} alt={t("orders.handover.signature")} className="h-16 rounded border border-line bg-white" />
            )}
          </div>
        </article>
      ))}
      {creatingType && <HandoverModal booking={booking} type={creatingType} onClose={() => setCreatingType(undefined)} />}
    </section>
  );
};
