import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Mail } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Badge } from "../../../../components/ui/Badge";
import { Button } from "../../../../components/ui/Button";
import { Select } from "../../../../components/ui/Select";
import { notify } from "../../../../components/ui/Notify";
import { bookingKeys } from "../../../../hooks/queries/bookingKeys";
import { useApiMutation } from "../../../../hooks/useApiMutation";
import { bookingService } from "../../../../services/booking.service";
import { BookingResponse, EmailTemplateType } from "../../../../types/booking";
import { formatDateTime } from "../../../../utils/format";

const RESENDABLE_TEMPLATES: EmailTemplateType[] = [
  "BOOKING_CONFIRMATION",
  "DEPOSIT_RECEIVED",
  "PICKUP_REMINDER",
  "RETURN_REMINDER",
  "RETURN_COMPLETED",
];

/** Lịch sử email đã gửi cho khách và gửi lại thủ công. */
export const EmailHistorySection: React.FC<{ booking: BookingResponse }> = ({ booking }) => {
  const { t } = useTranslation();
  const [template, setTemplate] = useState<EmailTemplateType>("BOOKING_CONFIRMATION");
  const { data: logs = [] } = useQuery({
    queryKey: bookingKeys.notifications(booking.id),
    queryFn: () => bookingService.getNotifications(booking.id),
  });
  const resendMutation = useApiMutation({
    mutationFn: () => bookingService.resendEmail(booking.id, template),
    invalidateKeys: [bookingKeys.notifications(booking.id)],
    // API trả 200 cả khi máy chủ mail từ chối, kết quả thật nằm trong nhật ký
    onSuccess: (log) => {
      if (log.status === "SENT") notify.success(t("orders.email.resendSuccess"));
      else notify.error(log.errorMessage || t("orders.email.resendFailed"));
    },
  });

  return (
    <section className="space-y-3 rounded-lg border border-line p-4" aria-label={t("orders.email.title")}>
      <h4 className="flex items-center gap-2 font-semibold text-ink">
        <Mail className="h-4 w-4 text-burgundy" />
        {t("orders.email.title")}
      </h4>
      {booking.customerEmail ? (
        <div className="flex flex-wrap items-end gap-2">
          <Select
            label={t("orders.email.template")}
            value={template}
            onChange={(event) => setTemplate(event.target.value as EmailTemplateType)}
            options={RESENDABLE_TEMPLATES.map((type) => ({ value: type, label: t(`orders.email.templates.${type}`) }))}
          />
          <Button size="sm" variant="secondary" isLoading={resendMutation.isPending} onClick={() => resendMutation.mutate()}>
            {t("orders.email.resend")}
          </Button>
        </div>
      ) : (
        <p className="text-sm text-ink-muted">{t("orders.email.noEmail")}</p>
      )}
      <ul className="divide-y divide-line text-sm">
        {logs.map((log) => (
          <li key={log.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
            <div>
              <p>{t(`orders.email.templates.${log.templateType}`)}</p>
              <p className="text-xs text-ink-muted">
                {log.recipientEmail} · {formatDateTime(log.sentAt ?? log.createdAt)}
              </p>
              {log.errorMessage && <p className="text-xs text-danger">{log.errorMessage}</p>}
            </div>
            <Badge variant={log.status === "SENT" ? "success" : "destructive"}>{t(`orders.email.status.${log.status}`)}</Badge>
          </li>
        ))}
      </ul>
    </section>
  );
};
