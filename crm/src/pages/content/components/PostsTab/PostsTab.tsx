import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { useTranslation } from "react-i18next";
import { ConfirmModal } from "../../../../components/common/ConfirmModal";
import { DataTable, ColumnType } from "../../../../components/common/DataTable";
import { ErrorState } from "../../../../components/common/ErrorState";
import { Badge } from "../../../../components/ui/Badge";
import { Button } from "../../../../components/ui/Button";
import { SearchField } from "../../../../components/ui/TextField";
import { contentKeys } from "../../../../hooks/queries/contentKeys";
import { useApiMutation } from "../../../../hooks/useApiMutation";
import { useDebouncedValue } from "../../../../hooks/useDebouncedValue";
import { contentService } from "../../../../services/content.service";
import { PostSummary } from "../../../../types/content";
import { formatDate } from "../../../../utils/format";
import { PostFormModal } from "../PostFormModal";

const PAGE_SIZE = 10;

export const PostsTab: React.FC = () => {
  const { t } = useTranslation();
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [editing, setEditing] = useState<{ id?: number }>();
  const [deleting, setDeleting] = useState<PostSummary>();
  const params = { search: useDebouncedValue(search.trim()), page, size: PAGE_SIZE };
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: contentKeys.posts(params),
    queryFn: () => contentService.getPosts(params),
  });
  const deleteMutation = useApiMutation({
    mutationFn: (post: PostSummary) => contentService.deletePost(post.id),
    successMessage: t("content.deleteSuccess"),
    invalidateKeys: [contentKeys.all],
    onSuccess: () => setDeleting(undefined),
  });

  const columns: ColumnType<PostSummary>[] = [
    {
      key: "title",
      title: t("content.post.title"),
      render: (_, post) => (
        <div className="flex items-center gap-3">
          <img src={post.thumbnailUrl} alt="" className="h-12 w-16 rounded-lg object-cover" />
          <div>
            <p className="font-medium">{post.title}</p>
            <p className="text-xs text-ink-muted">/{post.slug}</p>
          </div>
        </div>
      ),
    },
    {
      key: "status",
      title: t("common.status"),
      render: (_, post) => (
        <Badge variant={post.status === "PUBLISHED" ? "success" : "secondary"}>{t(`content.post.status.${post.status}`)}</Badge>
      ),
    },
    { key: "viewsCount", dataIndex: "viewsCount", title: t("content.post.views") },
    { key: "authorName", dataIndex: "authorName", title: t("content.post.author"), render: (value?: string) => value ?? "-" },
    { key: "createdAt", dataIndex: "createdAt", title: t("content.createdAt"), render: formatDate },
    {
      key: "actions",
      title: t("common.actions"),
      render: (_, post) => (
        <div className="flex gap-2">
          <Button size="sm" variant="secondary" onClick={() => setEditing({ id: post.id })} aria-label={`${t("common.edit")} ${post.title}`}>
            {t("common.edit")}
          </Button>
          <Button size="sm" variant="ghost" className="text-danger" onClick={() => setDeleting(post)} aria-label={`${t("common.delete")} ${post.title}`}>
            {t("common.delete")}
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SearchField
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
            setPage(0);
          }}
          placeholder={t("common.search")}
          aria-label={t("common.search")}
        />
        <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setEditing({})}>
          {t("content.post.create")}
        </Button>
      </div>
      {isError ? (
        <ErrorState onRetry={() => refetch()} />
      ) : (
        <DataTable
          columns={columns}
          dataSource={data?.content}
          loading={isLoading}
          emptyText={t("common.empty")}
          pagination={{ current: page + 1, pageSize: PAGE_SIZE, total: data?.totalElements ?? 0, onChange: (next) => setPage(next - 1) }}
        />
      )}
      {editing && <PostFormModal postId={editing.id} onClose={() => setEditing(undefined)} />}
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
