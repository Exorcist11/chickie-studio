import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Download } from "lucide-react";
import { useTranslation } from "react-i18next";
import { DataTable, ColumnType } from "../../components/common/DataTable";
import { ErrorState } from "../../components/common/ErrorState";
import { PageHeader } from "../../components/common/PageHeader";
import { PillTabs } from "../../components/common/PillTabs";
import { RevenueChart } from "../../components/common/RevenueChart";
import { StatCard } from "../../components/common/StatCard";
import { Button } from "../../components/ui/Button";
import { TextField } from "../../components/ui/TextField";
import { reportKeys } from "../../hooks/queries/reportKeys";
import { useApiMutation } from "../../hooks/useApiMutation";
import { reportService } from "../../services/report.service";
import { CategoryUtilization, DateRange, DeadStock, RevenuePoint, TopProduct } from "../../types/report";
import { formatCurrency, formatDate } from "../../utils/format";
import { saveFile } from "../../utils/saveFile";
import { getPresetRange, RangePreset } from "./presetRange";

type ReportTab = "revenue" | "products" | "warehouse" | "deadStock";

const REPORT_TABS: ReportTab[] = ["revenue", "products", "warehouse", "deadStock"];
const RANGE_PRESETS: RangePreset[] = ["today", "thisMonth", "lastMonth", "thisYear"];
const DEFAULT_IDLE_DAYS = 30;

const formatPercent = (value: number) => `${value.toFixed(1)}%`;

const RevenueReport: React.FC<{ range: DateRange }> = ({ range }) => {
  const { t } = useTranslation();
  const summaryQuery = useQuery({
    queryKey: reportKeys.report("summary", range),
    queryFn: () => reportService.getRevenueSummary(range),
  });
  const detailsQuery = useQuery({
    queryKey: reportKeys.report("details", range),
    queryFn: () => reportService.getRevenueDetails(range),
  });

  if (summaryQuery.isError || detailsQuery.isError) {
    return (
      <ErrorState
        onRetry={() => {
          summaryQuery.refetch();
          detailsQuery.refetch();
        }}
      />
    );
  }

  const summary = summaryQuery.data;
  const cards = [
    { key: "totalNetRevenue", value: summary?.totalNetRevenue },
    { key: "totalRentalIncome", value: summary?.totalRentalIncome },
    { key: "totalSurchargeIncome", value: summary?.totalSurchargeIncome },
    { key: "holdingDepositBalance", value: summary?.holdingDepositBalance },
    { key: "cashTotal", value: summary?.cashTotal },
    { key: "bankTransferTotal", value: summary?.bankTransferTotal },
    { key: "onlineTotal", value: summary?.onlineTotal },
  ];
  const columns: ColumnType<RevenuePoint>[] = [
    { key: "label", dataIndex: "label", title: t("reports.period") },
    { key: "rentalIncome", dataIndex: "rentalIncome", title: t("reports.totalRentalIncome"), render: formatCurrency },
    { key: "surchargeIncome", dataIndex: "surchargeIncome", title: t("reports.totalSurchargeIncome"), render: formatCurrency },
    { key: "depositCollected", dataIndex: "depositCollected", title: t("reports.depositCollected"), render: formatCurrency },
    { key: "depositRefunded", dataIndex: "depositRefunded", title: t("reports.depositRefunded"), render: formatCurrency },
    { key: "completedOrders", dataIndex: "completedOrders", title: t("reports.completedOrders") },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <StatCard key={card.key} title={t(`reports.${card.key}`)} value={formatCurrency(card.value)} />
        ))}
        <StatCard title={t("reports.completedOrders")} value={summary?.totalOrdersCompleted ?? 0} />
      </div>
      <p className="text-xs text-ink-muted">{t("reports.depositNote")}</p>
      <RevenueChart
        title={t("reports.chartTitle")}
        data={(detailsQuery.data ?? []).map((point) => ({
          label: point.label,
          revenue: point.rentalIncome + point.surchargeIncome,
        }))}
      />
      <DataTable
        columns={columns}
        dataSource={detailsQuery.data}
        loading={detailsQuery.isLoading}
        rowKey="label"
        pagination={false}
      />
    </div>
  );
};

const TopProductsReport: React.FC<{ range: DateRange }> = ({ range }) => {
  const { t } = useTranslation();
  const query = useQuery({
    queryKey: reportKeys.report("top-products", range),
    queryFn: () => reportService.getTopProducts(range),
  });
  const columns: ColumnType<TopProduct>[] = [
    { key: "rank", title: "#", render: (_value, _row, index) => index + 1 },
    { key: "productName", dataIndex: "productName", title: t("reports.product") },
    { key: "categoryName", dataIndex: "categoryName", title: t("reports.category") },
    { key: "rentalCount", dataIndex: "rentalCount", title: t("reports.rentalCount") },
    { key: "revenue", dataIndex: "revenue", title: t("reports.productRevenue"), render: formatCurrency },
    { key: "utilizationPercent", dataIndex: "utilizationPercent", title: t("reports.utilization"), render: formatPercent },
  ];
  if (query.isError) return <ErrorState onRetry={() => query.refetch()} />;
  return (
    <DataTable columns={columns} dataSource={query.data} loading={query.isLoading} rowKey={(row) => String(row.productId)} pagination={false} />
  );
};

const WarehouseReport: React.FC<{ range: DateRange }> = ({ range }) => {
  const { t } = useTranslation();
  const query = useQuery({
    queryKey: reportKeys.report("utilization", range),
    queryFn: () => reportService.getWarehouseUtilization(range),
  });
  const columns: ColumnType<CategoryUtilization>[] = [
    { key: "categoryName", dataIndex: "categoryName", title: t("reports.category") },
    { key: "itemCount", dataIndex: "itemCount", title: t("reports.itemCount") },
    { key: "rentedDays", dataIndex: "rentedDays", title: t("reports.rentedDays") },
    { key: "availableDays", dataIndex: "availableDays", title: t("reports.availableDays") },
    {
      key: "utilizationPercent",
      dataIndex: "utilizationPercent",
      title: t("reports.utilization"),
      render: (value: number, row) => (
        <div className="flex items-center gap-2">
          <progress max={100} value={value} aria-label={row.categoryName} className="h-2 w-28 accent-burgundy" />
          {formatPercent(value)}
        </div>
      ),
    },
  ];
  if (query.isError) return <ErrorState onRetry={() => query.refetch()} />;
  return (
    <DataTable columns={columns} dataSource={query.data} loading={query.isLoading} rowKey={(row) => String(row.categoryId)} pagination={false} />
  );
};

const DeadStockReport: React.FC = () => {
  const { t } = useTranslation();
  const [idleDays, setIdleDays] = useState(DEFAULT_IDLE_DAYS);
  const query = useQuery({
    queryKey: reportKeys.report("dead-stock", { idleDays }),
    queryFn: () => reportService.getDeadStock(idleDays),
  });
  const columns: ColumnType<DeadStock>[] = [
    { key: "productName", dataIndex: "productName", title: t("reports.product") },
    { key: "categoryName", dataIndex: "categoryName", title: t("reports.category") },
    { key: "itemCount", dataIndex: "itemCount", title: t("reports.itemCount") },
    { key: "rentalPrice", dataIndex: "rentalPrice", title: t("product.rentalPrice"), render: formatCurrency },
    {
      key: "lastRentedDate",
      dataIndex: "lastRentedDate",
      title: t("reports.lastRented"),
      render: (value?: string) => (value ? formatDate(value) : t("reports.neverRented")),
    },
    { key: "idleDays", dataIndex: "idleDays", title: t("reports.idleDays") },
  ];
  return (
    <div className="space-y-4">
      <div className="w-60">
      <TextField
        type="number"
        min={1}
        label={t("reports.idleDaysFilter")}
        value={idleDays}
        onChange={(event) => setIdleDays(Math.max(1, Number(event.target.value)))}
      />
      </div>
      {query.isError ? (
        <ErrorState onRetry={() => query.refetch()} />
      ) : (
        <DataTable columns={columns} dataSource={query.data} loading={query.isLoading} rowKey={(row) => String(row.productId)} pagination={false} />
      )}
    </div>
  );
};

export const ReportsPage: React.FC = () => {
  const { t } = useTranslation();
  const [tab, setTab] = useState<ReportTab>("revenue");
  const [range, setRange] = useState<DateRange>(() => getPresetRange("thisMonth"));
  const exportMutation = useApiMutation({
    mutationFn: () => reportService.exportRevenue(range),
    onSuccess: (blob) => saveFile(blob, `doanh-thu_${range.startDate}_${range.endDate}.xlsx`),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("reports.title")}
        subtitle={t("reports.subtitle")}
        actions={
          tab === "revenue" && (
            <Button leftIcon={<Download className="h-4 w-4" />} isLoading={exportMutation.isPending} onClick={() => exportMutation.mutate()}>
              {t("common.export")}
            </Button>
          )
        }
      />
      <PillTabs
        label={t("reports.title")}
        value={tab}
        onChange={setTab}
        tabs={REPORT_TABS.map((key) => ({ key, label: t(`reports.tabs.${key}`) }))}
      />
      {tab !== "deadStock" && (
        <div className="flex flex-wrap items-end gap-3">
          <div className="w-44">
          <TextField
            type="date"
            label={t("reports.from")}
            value={range.startDate}
            max={range.endDate}
            onChange={(event) => event.target.value && setRange({ ...range, startDate: event.target.value })}
          />
          </div>
          <div className="w-44">
          <TextField
            type="date"
            label={t("reports.to")}
            value={range.endDate}
            min={range.startDate}
            onChange={(event) => event.target.value && setRange({ ...range, endDate: event.target.value })}
          />
          </div>
          {RANGE_PRESETS.map((preset) => (
            <Button key={preset} variant="secondary" size="sm" onClick={() => setRange(getPresetRange(preset))}>
              {t(`reports.presets.${preset}`)}
            </Button>
          ))}
        </div>
      )}
      {tab === "revenue" && <RevenueReport range={range} />}
      {tab === "products" && <TopProductsReport range={range} />}
      {tab === "warehouse" && <WarehouseReport range={range} />}
      {tab === "deadStock" && <DeadStockReport />}
    </div>
  );
};
