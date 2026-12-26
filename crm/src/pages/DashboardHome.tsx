import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, CalendarClock, PackageCheck, RotateCcw, Shirt, Wallet } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { DataTable, ColumnType } from "../components/common/DataTable";
import { ErrorState } from "../components/common/ErrorState";
import { PageHeader } from "../components/common/PageHeader";
import { PillTabs } from "../components/common/PillTabs";
import { RevenueChart } from "../components/common/RevenueChart";
import { StatCard } from "../components/common/StatCard";
import { StatusBadge } from "../components/common/StatusBadge";
import { Badge } from "../components/ui/Badge";
import { Button } from "../components/ui/Button";
import { useAuth } from "../context/AuthContext";
import { reportKeys } from "../hooks/queries/reportKeys";
import { PermissionGate } from "../routes/PermissionGate";
import { reportService } from "../services/report.service";
import { ActionQueueItem, ActionQueueType } from "../types/report";
import { addDays, formatCurrency, formatDate, formatDateTime, toIsoDate } from "../utils/format";

const REFRESH_INTERVAL_MS = 60_000;
const CHART_DAYS = 7;

export const DashboardHome: React.FC = () => {
  const { t } = useTranslation();
  const { user, hasRole } = useAuth();
  const navigate = useNavigate();
  const [queueType, setQueueType] = useState<ActionQueueType>("DELIVER_TODAY");

  const today = new Date();
  const todayRange = { startDate: toIsoDate(today), endDate: toIsoDate(today) };
  const chartRange = { startDate: toIsoDate(addDays(today, 1 - CHART_DAYS)), endDate: toIsoDate(today) };

  const summaryQuery = useQuery({
    queryKey: reportKeys.dashboard(),
    queryFn: reportService.getDashboardSummary,
    refetchInterval: REFRESH_INTERVAL_MS,
  });
  const queueQuery = useQuery({
    queryKey: reportKeys.actionQueue(queueType),
    queryFn: () => reportService.getActionQueue(queueType),
    refetchInterval: REFRESH_INTERVAL_MS,
  });
  const revenueQuery = useQuery({
    queryKey: reportKeys.report("summary", todayRange),
    queryFn: () => reportService.getRevenueSummary(todayRange),
  });
  const chartQuery = useQuery({
    queryKey: reportKeys.report("chart", chartRange),
    queryFn: () => reportService.getRevenueDetails(chartRange),
    enabled: hasRole("ROLE_ADMIN"),
  });

  const summary = summaryQuery.data;
  const queueTabs: { key: ActionQueueType; count?: number }[] = [
    { key: "DELIVER_TODAY", count: summary?.todayDeliverCount },
    { key: "RETURN_TODAY", count: summary?.todayReturnCount },
    { key: "OVERDUE", count: summary?.overdueCount },
    { key: "EXPIRING_HOLD", count: summary?.expiringHoldCount },
  ];

  const columns: ColumnType<ActionQueueItem>[] = [
    {
      key: "booking",
      title: t("orders.bookingCode"),
      render: (_, row) => (
        <div className="space-y-1">
          <p className="font-semibold text-burgundy">{row.bookingCode}</p>
          <StatusBadge type="order" status={row.status} />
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
        </div>
      ),
    },
    {
      key: "items",
      title: t("dashboard.items"),
      render: (_, row) => (
        <ul className="space-y-1 text-xs">
          {row.items.map((item) => (
            <li key={item.bookingItemId}>
              {item.productName} ({item.variantName}) · <code>{item.barcode}</code>
            </li>
          ))}
        </ul>
      ),
    },
    {
      key: "deadline",
      title: t("dashboard.deadline"),
      render: (_, row) => {
        if (queueType === "EXPIRING_HOLD") return formatDateTime(row.holdExpiresAt);
        return formatDate(queueType === "DELIVER_TODAY" ? row.rentalStartDate : row.rentalEndDate);
      },
    },
    {
      key: "payment",
      title: t("dashboard.payment"),
      render: (_, row) => (
        <Badge variant={row.isRentalPaid ? "success" : "warning"}>
          {row.isRentalPaid ? t("dashboard.rentalPaid") : t("dashboard.rentalUnpaid")}
        </Badge>
      ),
    },
    {
      key: "actions",
      title: t("common.actions"),
      render: (_, row) => (
        <Button variant="outline" size="sm" onClick={() => navigate(`/orders?view=${row.bookingId}`)}>
          {t("dashboard.openOrder")}
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6" data-testid="dashboard-home">
      <PageHeader title={t("dashboard.greeting", { name: user?.fullName ?? "" })} subtitle={t("dashboard.subtitle")} />

      {summaryQuery.isError ? (
        <ErrorState onRetry={() => summaryQuery.refetch()} />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard title={t("dashboard.queue.DELIVER_TODAY")} value={summary?.todayDeliverCount ?? "-"} icon={<PackageCheck className="h-5 w-5" />} />
          <StatCard title={t("dashboard.queue.RETURN_TODAY")} value={summary?.todayReturnCount ?? "-"} icon={<RotateCcw className="h-5 w-5" />} />
          <StatCard title={t("dashboard.queue.OVERDUE")} value={summary?.overdueCount ?? "-"} icon={<AlertTriangle className="h-5 w-5 text-danger" />} />
          <StatCard title={t("dashboard.activeRentals")} value={summary?.totalActiveRentals ?? "-"} icon={<Shirt className="h-5 w-5" />} />
        </div>
      )}

      <section className="space-y-4" aria-label={t("dashboard.queueTitle")}>
        <h2 className="flex items-center gap-2 text-lg font-semibold text-ink">
          <CalendarClock className="h-5 w-5 text-burgundy" />
          {t("dashboard.queueTitle")}
        </h2>
        <PillTabs
          label={t("dashboard.queueTitle")}
          value={queueType}
          onChange={setQueueType}
          tabs={queueTabs.map((tab) => ({ ...tab, label: t(`dashboard.queue.${tab.key}`) }))}
        />
        {queueQuery.isError ? (
          <ErrorState onRetry={() => queueQuery.refetch()} />
        ) : (
          <DataTable
            columns={columns}
            dataSource={queueQuery.data}
            loading={queueQuery.isLoading}
            rowKey={(row) => String(row.bookingId)}
            pagination={false}
            emptyText={t("dashboard.queueEmpty")}
          />
        )}
      </section>

      <section className="grid grid-cols-1 gap-4 md:grid-cols-3" aria-label={t("dashboard.cashToday")}>
        <StatCard title={t("reports.cashTotal")} value={formatCurrency(revenueQuery.data?.cashTotal)} icon={<Wallet className="h-5 w-5" />} />
        <StatCard title={t("reports.bankTransferTotal")} value={formatCurrency(revenueQuery.data?.bankTransferTotal)} />
        <PermissionGate allowedRoles="ROLE_ADMIN">
          <StatCard title={t("dashboard.netRevenueToday")} value={formatCurrency(revenueQuery.data?.totalNetRevenue)} />
        </PermissionGate>
      </section>

      <PermissionGate allowedRoles="ROLE_ADMIN">
        <RevenueChart
          title={t("dashboard.weekRevenue")}
          data={(chartQuery.data ?? []).map((point) => ({
            label: point.label,
            revenue: point.rentalIncome + point.surchargeIncome,
            orders: point.completedOrders,
          }))}
        />
      </PermissionGate>
    </div>
  );
};

export default DashboardHome;
