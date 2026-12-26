import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { DataTable, ColumnType } from "../../components/common/DataTable";
import { ErrorState } from "../../components/common/ErrorState";
import { PageHeader } from "../../components/common/PageHeader";
import { PillTabs } from "../../components/common/PillTabs";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { SearchField } from "../../components/ui/TextField";
import { customerKeys } from "../../hooks/queries/customerKeys";
import { useDebouncedValue } from "../../hooks/useDebouncedValue";
import { customerService } from "../../services/customer.service";
import { CustomerSummary } from "../../types/customer";
import { formatCurrency, formatDate } from "../../utils/format";
import { CustomerDetailModal } from "./components/CustomerDetailModal";

const DEFAULT_PAGE_SIZE = 10;

export const CustomersPage: React.FC = () => {
  const { t } = useTranslation();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "blacklisted">("all");
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(DEFAULT_PAGE_SIZE);
  const [viewingId, setViewingId] = useState<number>();
  const debouncedSearch = useDebouncedValue(search.trim());

  const params = { search: debouncedSearch, blacklisted: filter === "blacklisted" ? true : undefined, page, size };
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: customerKeys.list(params),
    queryFn: () => customerService.getCustomers(params),
  });

  const columns: ColumnType<CustomerSummary>[] = [
    {
      key: "customer",
      title: t("customers.customer"),
      render: (_, row) => (
        <div>
          <p className="flex items-center gap-2 font-medium">
            {row.fullName}
            {row.isBlacklisted && <Badge variant="destructive">{t("customers.blacklisted")}</Badge>}
          </p>
          <p className="text-xs text-ink-muted">{row.phone}</p>
        </div>
      ),
    },
    { key: "email", dataIndex: "email", title: t("customers.email"), render: (value?: string) => value || "-" },
    { key: "totalOrders", dataIndex: "totalOrders", title: t("customers.totalOrders") },
    { key: "totalSpent", dataIndex: "totalSpent", title: t("customers.totalSpent"), render: formatCurrency },
    { key: "createdAt", dataIndex: "createdAt", title: t("customers.since"), render: formatDate },
    {
      key: "actions",
      title: t("common.actions"),
      render: (_, row) => (
        <Button variant="outline" size="sm" onClick={() => setViewingId(row.id)} aria-label={`${t("common.view")} ${row.fullName}`}>
          {t("common.view")}
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title={t("customers.title")} subtitle={t("customers.subtitle")} />
      <div className="flex flex-wrap items-center justify-between gap-4">
        <PillTabs
          label={t("customers.title")}
          value={filter}
          onChange={(key) => {
            setFilter(key);
            setPage(0);
          }}
          tabs={[
            { key: "all", label: t("common.all") },
            { key: "blacklisted", label: t("customers.blacklisted") },
          ]}
        />
        <SearchField
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
            setPage(0);
          }}
          placeholder={t("customers.searchPlaceholder")}
          aria-label={t("customers.searchPlaceholder")}
        />
      </div>
      {isError ? (
        <ErrorState onRetry={() => refetch()} />
      ) : (
        <DataTable
          columns={columns}
          dataSource={data?.content}
          loading={isLoading}
          emptyText={t("common.empty")}
          pagination={{
            current: page + 1,
            pageSize: size,
            total: data?.totalElements ?? 0,
            onChange: (nextPage, nextSize) => {
              setPage(nextPage - 1);
              setSize(nextSize);
            },
          }}
        />
      )}
      {viewingId !== undefined && <CustomerDetailModal customerId={viewingId} onClose={() => setViewingId(undefined)} />}
    </div>
  );
};
