import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { ConfirmModal } from "../../components/common/ConfirmModal";
import { DataTable, ColumnType } from "../../components/common/DataTable";
import { ErrorState } from "../../components/common/ErrorState";
import { PageHeader } from "../../components/common/PageHeader";
import { Badge, BadgeVariant } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { TextField } from "../../components/ui/TextField";
import { fittingKeys } from "../../hooks/queries/fittingKeys";
import { useApiMutation } from "../../hooks/useApiMutation";
import { fittingService } from "../../services/fitting.service";
import { FittingAppointment, FittingStatus } from "../../types/fitting";
import { addDays, toIsoDate } from "../../utils/format";

const STATUS_VARIANT: Record<FittingStatus, BadgeVariant> = {
  CONFIRMED: "accent",
  ARRIVED: "warning",
  COMPLETED: "success",
  CANCELLED: "secondary",
};
const NEXT_STATUS: Partial<Record<FittingStatus, FittingStatus>> = { CONFIRMED: "ARRIVED", ARRIVED: "COMPLETED" };

export const FittingsPage: React.FC = () => {
  const { t } = useTranslation();
  const [date, setDate] = useState(() => toIsoDate(new Date()));
  const [cancelling, setCancelling] = useState<FittingAppointment>();
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: fittingKeys.list(date, date),
    queryFn: () => fittingService.getAppointments(date, date),
  });
  const mutation = useApiMutation({
    mutationFn: ({ id, status }: { id: number; status: FittingStatus }) => fittingService.updateStatus(id, status),
    successMessage: t("fittings.updateSuccess"),
    invalidateKeys: [fittingKeys.all],
    onSuccess: () => setCancelling(undefined),
  });

  const shiftDate = (days: number) => setDate(toIsoDate(addDays(new Date(`${date}T00:00:00`), days)));

  const columns: ColumnType<FittingAppointment>[] = [
    {
      key: "timeSlot",
      title: t("fittings.time"),
      render: (_, row) => (
        <div>
          <p className="font-semibold">{row.timeSlot}</p>
          <p className="text-xs text-ink-muted">{t("fittings.room", { number: row.roomNumber })}</p>
        </div>
      ),
    },
    {
      key: "customer",
      title: t("orders.customer"),
      render: (_, row) => (
        <div>
          <p className="font-medium">{row.customerName}</p>
          <a href={`tel:${row.customerPhone}`} className="text-xs text-ink-muted hover:text-burgundy">
            {row.customerPhone}
          </a>
          <p className="text-xs text-ink-muted">{row.appointmentCode}</p>
        </div>
      ),
    },
    {
      key: "wishlist",
      title: t("fittings.wishlist"),
      render: (_, row) => (
        <div className="text-sm">
          {row.wishlist.map((product) => product.name).join(", ") || "-"}
          {row.note && <p className="text-xs text-ink-muted">{row.note}</p>}
        </div>
      ),
    },
    {
      key: "status",
      title: t("common.status"),
      render: (_, row) => <Badge variant={STATUS_VARIANT[row.status]}>{t(`fittings.status.${row.status}`)}</Badge>,
    },
    {
      key: "actions",
      title: t("common.actions"),
      render: (_, row) => {
        const nextStatus = NEXT_STATUS[row.status];
        if (!nextStatus) return "-";
        return (
          <div className="flex gap-2">
            <Button size="sm" disabled={mutation.isPending} onClick={() => mutation.mutate({ id: row.id, status: nextStatus })}>
              {t(`fittings.actions.${nextStatus}`)}
            </Button>
            <Button size="sm" variant="ghost" className="text-danger" onClick={() => setCancelling(row)}>
              {t("fittings.actions.CANCELLED")}
            </Button>
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title={t("fittings.title")} subtitle={t("fittings.subtitle")} />
      <div className="flex items-end gap-2">
        <Button variant="secondary" size="icon" aria-label={t("fittings.previousDay")} onClick={() => shiftDate(-1)}>
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <div className="w-44">
          <TextField type="date" label={t("fittings.date")} value={date} onChange={(event) => event.target.value && setDate(event.target.value)} />
        </div>
        <Button variant="secondary" size="icon" aria-label={t("fittings.nextDay")} onClick={() => shiftDate(1)}>
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
      {isError ? (
        <ErrorState onRetry={() => refetch()} />
      ) : (
        <DataTable columns={columns} dataSource={data} loading={isLoading} pagination={false} emptyText={t("fittings.empty")} />
      )}
      <ConfirmModal
        open={Boolean(cancelling)}
        title={t("fittings.cancelTitle")}
        content={t("fittings.cancelContent", { name: cancelling?.customerName, time: cancelling?.timeSlot })}
        isDestructive
        confirmLoading={mutation.isPending}
        onCancel={() => setCancelling(undefined)}
        onConfirm={() => cancelling && mutation.mutate({ id: cancelling.id, status: "CANCELLED" })}
      />
    </div>
  );
};
