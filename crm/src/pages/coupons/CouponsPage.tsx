import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { useTranslation } from "react-i18next";
import { DataTable, ColumnType } from "../../components/common/DataTable";
import { ErrorState } from "../../components/common/ErrorState";
import { PageHeader } from "../../components/common/PageHeader";
import { Button } from "../../components/ui/Button";
import { Switch } from "../../components/ui/Switch";
import { promotionKeys } from "../../hooks/queries/promotionKeys";
import { useApiMutation } from "../../hooks/useApiMutation";
import { promotionService } from "../../services/promotion.service";
import { Coupon } from "../../types/promotion";
import { formatCurrency, formatDateTime } from "../../utils/format";
import { CouponFormModal } from "./components/CouponFormModal";

export const CouponsPage: React.FC = () => {
  const { t } = useTranslation();
  const [isCreating, setIsCreating] = useState(false);
  const { data, isLoading, isError, refetch } = useQuery({ queryKey: promotionKeys.coupons(), queryFn: promotionService.getCoupons });
  const statusMutation = useApiMutation({
    mutationFn: (coupon: Coupon) => promotionService.updateCouponStatus(coupon.id, !coupon.isActive),
    invalidateKeys: [promotionKeys.coupons()],
  });

  const columns: ColumnType<Coupon>[] = [
    { key: "code", dataIndex: "code", title: t("coupons.code"), render: (value: string) => <code className="font-semibold text-burgundy">{value}</code> },
    {
      key: "discount",
      title: t("coupons.discount"),
      render: (_, coupon) => (
        <div className="text-sm">
          <p className="font-medium">
            {coupon.discountType === "PERCENTAGE" ? `${coupon.discountValue}%` : formatCurrency(coupon.discountValue)}
          </p>
          {coupon.maxDiscountAmount && <p className="text-xs text-ink-muted">{t("coupons.upTo", { amount: formatCurrency(coupon.maxDiscountAmount) })}</p>}
        </div>
      ),
    },
    { key: "minOrderAmount", dataIndex: "minOrderAmount", title: t("coupons.minOrderAmount"), render: formatCurrency },
    { key: "usage", title: t("coupons.usage"), render: (_, coupon) => `${coupon.usedCount}/${coupon.usageLimit}` },
    {
      key: "period",
      title: t("coupons.period"),
      render: (_, coupon) => (
        <span className="text-xs">
          {formatDateTime(coupon.startDate)} – {formatDateTime(coupon.endDate)}
        </span>
      ),
    },
    {
      key: "isActive",
      title: t("common.status"),
      render: (_, coupon) => (
        <Switch
          checked={coupon.isActive}
          disabled={statusMutation.isPending}
          onCheckedChange={() => statusMutation.mutate(coupon)}
          aria-label={t("coupons.toggle", { code: coupon.code })}
        />
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("coupons.title")}
        subtitle={t("coupons.subtitle")}
        actions={
          <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setIsCreating(true)}>
            {t("coupons.create")}
          </Button>
        }
      />
      {isError ? (
        <ErrorState onRetry={() => refetch()} />
      ) : (
        <DataTable columns={columns} dataSource={data} loading={isLoading} pagination={false} emptyText={t("common.empty")} />
      )}
      {isCreating && <CouponFormModal onClose={() => setIsCreating(false)} />}
    </div>
  );
};
