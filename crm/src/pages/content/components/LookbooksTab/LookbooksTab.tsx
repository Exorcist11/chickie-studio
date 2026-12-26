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
import { Lookbook } from "../../../../types/content";
import { LookbookFormModal } from "../LookbookFormModal";
import { LookbookItemsModal } from "../LookbookItemsModal";

export const LookbooksTab: React.FC = () => {
  const { t } = useTranslation();
  const [editing, setEditing] = useState<{ lookbook?: Lookbook }>();
  const [managing, setManaging] = useState<Lookbook>();
  const [deleting, setDeleting] = useState<Lookbook>();
  const { data, isLoading, isError, refetch } = useQuery({ queryKey: contentKeys.lookbooks(), queryFn: contentService.getLookbooks });
  const deleteMutation = useApiMutation({
    mutationFn: (lookbook: Lookbook) => contentService.deleteLookbook(lookbook.id),
    successMessage: t("content.deleteSuccess"),
    invalidateKeys: [contentKeys.all],
    onSuccess: () => setDeleting(undefined),
  });

  const columns: ColumnType<Lookbook>[] = [
    {
      key: "title",
      title: t("content.lookbook.title"),
      render: (_, lookbook) => (
        <div className="flex items-center gap-3">
          <img src={lookbook.coverImageUrl} alt="" className="h-14 w-11 rounded-lg object-cover" />
          <div>
            <p className="font-medium">{lookbook.title}</p>
            <p className="text-xs text-ink-muted">/{lookbook.slug}</p>
          </div>
        </div>
      ),
    },
    {
      key: "season",
      title: t("content.lookbook.season"),
      render: (_, lookbook) => (lookbook.season ? t(`content.lookbook.seasons.${lookbook.season}`) : "-"),
    },
    { key: "itemCount", dataIndex: "itemCount", title: t("content.lookbook.images") },
    {
      key: "isActive",
      title: t("common.status"),
      render: (_, lookbook) => (
        <Badge variant={lookbook.isActive ? "success" : "secondary"}>{t(lookbook.isActive ? "common.active" : "common.hidden")}</Badge>
      ),
    },
    {
      key: "actions",
      title: t("common.actions"),
      render: (_, lookbook) => (
        <div className="flex gap-2">
          <Button size="sm" onClick={() => setManaging(lookbook)} aria-label={`${t("content.lookbook.manageImages")} ${lookbook.title}`}>
            {t("content.lookbook.manageImages")}
          </Button>
          <Button size="sm" variant="secondary" onClick={() => setEditing({ lookbook })} aria-label={`${t("common.edit")} ${lookbook.title}`}>
            {t("common.edit")}
          </Button>
          <Button size="sm" variant="ghost" className="text-danger" onClick={() => setDeleting(lookbook)} aria-label={`${t("common.delete")} ${lookbook.title}`}>
            {t("common.delete")}
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setEditing({})}>
          {t("content.lookbook.create")}
        </Button>
      </div>
      {isError ? (
        <ErrorState onRetry={() => refetch()} />
      ) : (
        <DataTable columns={columns} dataSource={data} loading={isLoading} pagination={false} emptyText={t("common.empty")} />
      )}
      {editing && <LookbookFormModal lookbook={editing.lookbook} onClose={() => setEditing(undefined)} />}
      {managing && <LookbookItemsModal lookbookId={managing.id} title={managing.title} onClose={() => setManaging(undefined)} />}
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
