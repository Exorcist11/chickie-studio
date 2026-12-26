import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { useTranslation } from "react-i18next";
import { ConfirmModal } from "../../../../components/common/ConfirmModal";
import { DataTable, ColumnType } from "../../../../components/common/DataTable";
import { ErrorState } from "../../../../components/common/ErrorState";
import { Badge } from "../../../../components/ui/Badge";
import { Button } from "../../../../components/ui/Button";
import { contentKeys } from "../../../../hooks/queries/contentKeys";
import { useApiMutation } from "../../../../hooks/useApiMutation";
import { contentService } from "../../../../services/content.service";
import { Banner } from "../../../../types/content";
import { formatDateTime } from "../../../../utils/format";
import { BannerFormModal } from "../BannerFormModal";

export const BannersTab: React.FC = () => {
  const { t } = useTranslation();
  const [editing, setEditing] = useState<{ banner?: Banner }>();
  const [deleting, setDeleting] = useState<Banner>();
  const { data, isLoading, isError, refetch } = useQuery({ queryKey: contentKeys.banners(), queryFn: contentService.getBanners });
  const deleteMutation = useApiMutation({
    mutationFn: (banner: Banner) => contentService.deleteBanner(banner.id),
    successMessage: t("content.deleteSuccess"),
    invalidateKeys: [contentKeys.banners()],
    onSuccess: () => setDeleting(undefined),
  });

  const columns: ColumnType<Banner>[] = [
    { key: "sortOrder", dataIndex: "sortOrder", title: "#" },
    {
      key: "title",
      title: t("content.banner.title"),
      render: (_, banner) => (
        <div className="flex items-center gap-3">
          <img src={banner.desktopImageUrl} alt="" className="h-12 w-24 rounded object-cover" />
          <div>
            <p className="font-medium">{banner.title}</p>
            <p className="text-xs text-ink-muted">{banner.ctaLink}</p>
          </div>
        </div>
      ),
    },
    {
      key: "schedule",
      title: t("content.banner.schedule"),
      render: (_, banner) => (
        <span className="text-xs">
          {formatDateTime(banner.startDate)} → {formatDateTime(banner.endDate)}
        </span>
      ),
    },
    {
      key: "isActive",
      title: t("common.status"),
      render: (_, banner) => <Badge variant={banner.isActive ? "success" : "secondary"}>{t(banner.isActive ? "common.active" : "common.hidden")}</Badge>,
    },
    {
      key: "actions",
      title: t("common.actions"),
      render: (_, banner) => (
        <div className="flex gap-2">
          <Button size="sm" variant="secondary" onClick={() => setEditing({ banner })} aria-label={`${t("common.edit")} ${banner.title}`}>
            {t("common.edit")}
          </Button>
          <Button size="sm" variant="ghost" className="text-danger" onClick={() => setDeleting(banner)} aria-label={`${t("common.delete")} ${banner.title}`}>
            {t("common.delete")}
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-ink-muted">{t("content.banner.hint")}</p>
        <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setEditing({})}>
          {t("content.banner.create")}
        </Button>
      </div>
      {isError ? (
        <ErrorState onRetry={() => refetch()} />
      ) : (
        <DataTable columns={columns} dataSource={data} loading={isLoading} pagination={false} emptyText={t("common.empty")} />
      )}
      {editing && <BannerFormModal banner={editing.banner} onClose={() => setEditing(undefined)} />}
      <ConfirmModal
        open={Boolean(deleting)}
        title={t("content.deleteTitle")}
        content={t("content.deleteContent", { name: deleting?.title })}
        isDestructive
        confirmLoading={deleteMutation.isPending}
        onCancel={() => setDeleting(undefined)}
        onConfirm={() => deleting && deleteMutation.mutate(deleting)}
      />
    </div>
  );
};
