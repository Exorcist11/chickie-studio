import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { useTranslation } from "react-i18next";
import { ConfirmModal } from "../../components/common/ConfirmModal";
import { DataTable, ColumnType } from "../../components/common/DataTable";
import { ErrorState } from "../../components/common/ErrorState";
import { PageHeader } from "../../components/common/PageHeader";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { promotionKeys } from "../../hooks/queries/promotionKeys";
import { useApiMutation } from "../../hooks/useApiMutation";
import { PermissionGate } from "../../routes/PermissionGate";
import { promotionService } from "../../services/promotion.service";
import { Combo } from "../../types/promotion";
import { formatCurrency } from "../../utils/format";
import { ComboFormModal } from "./components/ComboFormModal";

export const CombosPage: React.FC = () => {
  const { t } = useTranslation();
  const [editing, setEditing] = useState<{ combo?: Combo }>();
  const [deleting, setDeleting] = useState<Combo>();
  const { data, isLoading, isError, refetch } = useQuery({ queryKey: promotionKeys.combos(), queryFn: promotionService.getCombos });
  const deleteMutation = useApiMutation({
    mutationFn: (combo: Combo) => promotionService.deleteCombo(combo.id),
    successMessage: t("combos.deleteSuccess"),
    invalidateKeys: [promotionKeys.combos()],
    onSuccess: () => setDeleting(undefined),
  });

  const columns: ColumnType<Combo>[] = [
    {
      key: "name",
      title: t("combos.name"),
      render: (_, combo) => (
        <div className="flex items-center gap-3">
          {combo.imageUrl && <img src={combo.imageUrl} alt="" className="h-12 w-12 rounded-lg object-cover" />}
          <div>
            <p className="font-medium">{combo.name}</p>
            <p className="text-xs text-ink-muted">{combo.products.map((product) => product.name).join(" + ")}</p>
          </div>
        </div>
      ),
    },
    {
      key: "rentalPrice",
      title: t("combos.rentalPrice"),
      render: (_, combo) => (
        <div>
          <p className="font-semibold">{formatCurrency(combo.rentalPrice)}</p>
          {combo.savings > 0 && <p className="text-xs text-ink-muted">{t("combos.savings", { amount: formatCurrency(combo.savings) })}</p>}
        </div>
      ),
    },
    { key: "depositPrice", dataIndex: "depositPrice", title: t("combos.depositPrice"), render: formatCurrency },
    {
      key: "isActive",
      dataIndex: "isActive",
      title: t("common.status"),
      render: (isActive: boolean) => <Badge variant={isActive ? "success" : "secondary"}>{t(isActive ? "common.active" : "common.hidden")}</Badge>,
    },
    {
      key: "actions",
      title: t("common.actions"),
      render: (_, combo) => (
        <PermissionGate allowedRoles="ROLE_ADMIN">
          <div className="flex gap-2">
            <Button size="sm" variant="secondary" onClick={() => setEditing({ combo })} aria-label={`${t("common.edit")} ${combo.name}`}>
              {t("common.edit")}
            </Button>
            <Button size="sm" variant="ghost" className="text-danger" onClick={() => setDeleting(combo)} aria-label={`${t("common.delete")} ${combo.name}`}>
              {t("common.delete")}
            </Button>
          </div>
        </PermissionGate>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("combos.title")}
        subtitle={t("combos.subtitle")}
        actions={
          <PermissionGate allowedRoles="ROLE_ADMIN">
            <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setEditing({})}>
              {t("combos.create")}
            </Button>
          </PermissionGate>
        }
      />
      {isError ? (
        <ErrorState onRetry={() => refetch()} />
      ) : (
        <DataTable columns={columns} dataSource={data} loading={isLoading} pagination={false} emptyText={t("common.empty")} />
      )}
      {editing && <ComboFormModal combo={editing.combo} onClose={() => setEditing(undefined)} />}
      <ConfirmModal
        open={Boolean(deleting)}
        title={t("combos.deleteTitle")}
        content={t("combos.deleteContent", { name: deleting?.name })}
        isDestructive
        confirmLoading={deleteMutation.isPending}
        onCancel={() => setDeleting(undefined)}
        onConfirm={() => deleting && deleteMutation.mutate(deleting)}
      />
    </div>
  );
};
