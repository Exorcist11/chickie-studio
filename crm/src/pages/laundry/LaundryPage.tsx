import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, CheckCircle2, Shirt, Wrench } from "lucide-react";
import { useTranslation } from "react-i18next";
import { DataTable, ColumnType } from "../../components/common/DataTable";
import { ErrorState } from "../../components/common/ErrorState";
import { PageHeader } from "../../components/common/PageHeader";
import { PillTabs } from "../../components/common/PillTabs";
import { ReasonModal } from "../../components/common/ReasonModal";
import { StatCard } from "../../components/common/StatCard";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { useAuth } from "../../context/AuthContext";
import { laundryKeys } from "../../hooks/queries/laundryKeys";
import { productItemKeys } from "../../hooks/queries/productItemKeys";
import { useApiMutation } from "../../hooks/useApiMutation";
import { laundryService } from "../../services/laundry.service";
import { LaundryQueryParams, LaundryTask } from "../../types/laundry";
import { formatCurrency, formatDate, toIsoDate } from "../../utils/format";
import { VendorModal } from "./components/VendorModal";

type LaundryTab = "all" | "laundry" | "repair" | "urgent";
type ReasonAction = "complete" | "transferRepair" | "retire";

const TAB_PARAMS: Record<LaundryTab, LaundryQueryParams> = {
  all: {},
  laundry: { taskType: "LAUNDRY" },
  repair: { taskType: "REPAIR" },
  urgent: { urgent: true },
};

export const LaundryPage: React.FC = () => {
  const { t } = useTranslation();
  const { hasRole } = useAuth();
  const [tab, setTab] = useState<LaundryTab>("all");
  const [vendorTask, setVendorTask] = useState<{ task: LaundryTask; isUpdate: boolean }>();
  const [pendingAction, setPendingAction] = useState<{ task: LaundryTask; action: ReasonAction }>();

  const params = TAB_PARAMS[tab];
  const queueQuery = useQuery({ queryKey: laundryKeys.queue(params), queryFn: () => laundryService.getQueue(params) });
  const { data: summary } = useQuery({ queryKey: laundryKeys.summary(), queryFn: laundryService.getSummary });

  const actionMutation = useApiMutation({
    mutationFn: ({ task, action, text }: { task: LaundryTask; action: ReasonAction; text: string }) => {
      if (action === "complete") return laundryService.complete(task.id, text || undefined);
      if (action === "retire") return laundryService.retire(task.id, text);
      return laundryService.transferToRepair(task.id, text);
    },
    successMessage: t("laundry.actionSuccess"),
    invalidateKeys: [laundryKeys.all, productItemKeys.all],
    onSuccess: () => setPendingAction(undefined),
  });

  const today = toIsoDate(new Date());
  const columns: ColumnType<LaundryTask>[] = [
    {
      key: "item",
      title: t("laundry.item"),
      render: (_, task) => (
        <div>
          <p className="font-medium">{task.productName}</p>
          <p className="text-xs text-ink-muted">
            {task.variantName} · <code>{task.barcode}</code>
          </p>
        </div>
      ),
    },
    {
      key: "taskType",
      title: t("laundry.task"),
      render: (_, task) => (
        <div className="space-y-1 text-sm">
          <Badge variant={task.taskType.startsWith("LAUNDRY") ? "accent" : "warning"}>{t(`laundry.types.${task.taskType}`)}</Badge>
          {task.vendorName && <p>{task.vendorName}</p>}
          {task.issueDescription && <p className="text-xs text-ink-muted">{task.issueDescription}</p>}
        </div>
      ),
    },
    {
      key: "expectedReadyDate",
      title: t("laundry.expectedReadyDate"),
      render: (_, task) => {
        const isLate = Boolean(task.expectedReadyDate && task.expectedReadyDate < today);
        return <span className={isLate ? "font-semibold text-danger" : undefined}>{formatDate(task.expectedReadyDate)}</span>;
      },
    },
    { key: "cost", dataIndex: "cost", title: t("laundry.cost"), render: formatCurrency },
    {
      key: "nextBooking",
      title: t("laundry.nextBooking"),
      render: (_, task) =>
        task.nextBooking ? (
          <div className="text-sm">
            <p>
              {task.nextBooking.bookingCode} · {formatDate(task.nextBooking.rentalStartDate)}
            </p>
            {task.nextBooking.isUrgent && <Badge variant="destructive">{t("laundry.urgent")}</Badge>}
          </div>
        ) : (
          "-"
        ),
    },
    {
      key: "actions",
      title: t("common.actions"),
      render: (_, task) => (
        <div className="flex flex-wrap gap-2">
          <Button size="sm" onClick={() => setPendingAction({ task, action: "complete" })}>
            {t("laundry.complete.action")}
          </Button>
          <Button size="sm" variant="secondary" onClick={() => setVendorTask({ task, isUpdate: false })}>
            {t("laundry.sendVendor")}
          </Button>
          <Button size="sm" variant="secondary" onClick={() => setVendorTask({ task, isUpdate: true })}>
            {t("common.edit")}
          </Button>
          {task.taskType.startsWith("LAUNDRY") && (
            <Button size="sm" variant="secondary" onClick={() => setPendingAction({ task, action: "transferRepair" })}>
              {t("laundry.transferRepair.action")}
            </Button>
          )}
          {hasRole("ROLE_ADMIN") && (
            <Button size="sm" variant="ghost" className="text-danger" onClick={() => setPendingAction({ task, action: "retire" })}>
              {t("laundry.retire.action")}
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title={t("laundry.title")} subtitle={t("laundry.subtitle")} />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title={t("laundry.summary.inLaundry")} value={summary?.inLaundry ?? "-"} icon={<Shirt className="h-5 w-5" />} />
        <StatCard title={t("laundry.summary.inMaintenance")} value={summary?.inMaintenance ?? "-"} icon={<Wrench className="h-5 w-5" />} />
        <StatCard title={t("laundry.summary.urgent")} value={summary?.urgent ?? "-"} icon={<AlertTriangle className="h-5 w-5 text-danger" />} />
        <StatCard title={t("laundry.summary.completedThisWeek")} value={summary?.completedThisWeek ?? "-"} icon={<CheckCircle2 className="h-5 w-5" />} />
      </div>
      <PillTabs
        label={t("laundry.title")}
        value={tab}
        onChange={setTab}
        tabs={(Object.keys(TAB_PARAMS) as LaundryTab[]).map((key) => ({ key, label: t(`laundry.tabs.${key}`) }))}
      />
      {queueQuery.isError ? (
        <ErrorState onRetry={() => queueQuery.refetch()} />
      ) : (
        <DataTable columns={columns} dataSource={queueQuery.data} loading={queueQuery.isLoading} pagination={false} emptyText={t("laundry.empty")} />
      )}
      {vendorTask && <VendorModal task={vendorTask.task} isUpdate={vendorTask.isUpdate} onClose={() => setVendorTask(undefined)} />}
      {pendingAction && (
        <ReasonModal
          title={t(`laundry.${pendingAction.action}.title`)}
          description={`${pendingAction.task.productName} · ${pendingAction.task.barcode}`}
          label={t(`laundry.${pendingAction.action}.label`)}
          minLength={pendingAction.action === "complete" ? 0 : 1}
          maxLength={pendingAction.action === "complete" ? 255 : 500}
          isDestructive={pendingAction.action === "retire"}
          isSubmitting={actionMutation.isPending}
          onClose={() => setPendingAction(undefined)}
          onConfirm={(text) => actionMutation.mutate({ ...pendingAction, text })}
        />
      )}
    </div>
  );
};
