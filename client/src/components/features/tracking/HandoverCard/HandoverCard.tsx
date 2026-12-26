"use client";

import * as React from "react";
import Image from "next/image";
import { ClipboardCheck } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui";
import { confirmHandover, getHandovers } from "@/lib/api/booking";
import { getApiErrorMessage } from "@/lib/api/http";
import { formatImageUrl } from "@/lib/api/product";
import { formatDate } from "@/lib/format";
import { BookingTrackingRequest, Handover } from "@/types/booking";

export type HandoverCardProps = BookingTrackingRequest;

/** Biên bản giao/nhận đồ kèm ảnh hiện trạng; khách xác nhận đã nhận đồ tại đây (BOK-009). */
export const HandoverCard: React.FC<HandoverCardProps> = ({ bookingCode, phone }) => {
  const t = useTranslations("handover");
  const [handovers, setHandovers] = React.useState<Handover[]>([]);
  const [isConfirming, setIsConfirming] = React.useState(false);
  const [error, setError] = React.useState("");

  React.useEffect(() => {
    let isActive = true;
    getHandovers({ bookingCode, phone })
      .then((data) => isActive && setHandovers(data))
      .catch((err: unknown) => {
        if (isActive) setError(getApiErrorMessage(err, t("loadError")));
      });
    return () => {
      isActive = false;
    };
  }, [bookingCode, phone, t]);

  const handleConfirm = async () => {
    setIsConfirming(true);
    setError("");
    try {
      const confirmed = await confirmHandover({ bookingCode, phone });
      setHandovers((current) =>
        current.map((item) => (item.id === confirmed.id ? confirmed : item))
      );
    } catch (err) {
      setError(getApiErrorMessage(err, t("confirmError")));
    } finally {
      setIsConfirming(false);
    }
  };

  if (handovers.length === 0 && !error) return null;
  // Máy chủ chỉ xác nhận biên bản giao mới nhất
  const latestDeliveryId = Math.max(
    ...handovers.filter(({ type }) => type === "DELIVERY").map(({ id }) => id)
  );

  return (
    <section className="bg-white border border-line rounded-2xl p-6 space-y-5" aria-labelledby="handover-title">
      <h3 id="handover-title" className="font-serif text-lg font-bold text-ink flex items-center gap-2">
        <ClipboardCheck className="w-5 h-5 text-burgundy" aria-hidden="true" />
        {t("title")}
      </h3>
      {handovers.map((handover) => (
        <article key={handover.id} className="space-y-3 border-t border-line pt-4">
          <p className="text-sm font-semibold text-ink">
            {handover.type === "DELIVERY" ? t("delivery") : t("return")} •{" "}
            {formatDate(handover.createdAt)}
          </p>
          {handover.staffNote && <p className="text-sm text-ink-muted">{handover.staffNote}</p>}
          <ul className="flex flex-wrap gap-2">
            {handover.evidenceImages.map((url, index) => (
              <li key={url}>
                <a href={formatImageUrl(url)} target="_blank" rel="noopener noreferrer">
                  <Image
                    src={formatImageUrl(url)}
                    alt={t("imageAlt", { index: index + 1 })}
                    width={96}
                    height={96}
                    className="w-24 h-24 object-cover rounded-lg border border-line"
                  />
                </a>
              </li>
            ))}
          </ul>
          {handover.customerConfirmedAt && (
            <p className="text-sm font-medium text-success">
              {t("confirmedAt", { date: formatDate(handover.customerConfirmedAt) })}
            </p>
          )}
          {!handover.customerConfirmedAt && handover.id === latestDeliveryId && (
            <div className="space-y-2">
              <p className="text-xs text-ink-muted">{t("confirmHint")}</p>
              <Button type="button" size="sm" isLoading={isConfirming} onClick={handleConfirm}>
                {t("confirm")}
              </Button>
            </div>
          )}
        </article>
      ))}
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
    </section>
  );
};
