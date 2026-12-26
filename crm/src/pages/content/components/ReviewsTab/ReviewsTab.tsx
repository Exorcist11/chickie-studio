import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { EmptyState } from "../../../../components/common/EmptyState";
import { ErrorState } from "../../../../components/common/ErrorState";
import { PillTabs } from "../../../../components/common/PillTabs";
import { ReasonModal } from "../../../../components/common/ReasonModal";
import { Badge } from "../../../../components/ui/Badge";
import { Button } from "../../../../components/ui/Button";
import { Pagination } from "../../../../components/ui/Pagination";
import { Rating } from "../../../../components/ui/Rating";
import { contentKeys } from "../../../../hooks/queries/contentKeys";
import { useApiMutation } from "../../../../hooks/useApiMutation";
import { contentService } from "../../../../services/content.service";
import { AdminReview, ModerateReviewInput, ReviewStatus } from "../../../../types/content";
import { formatDateTime } from "../../../../utils/format";

const PAGE_SIZE = 10;
const REVIEW_STATUSES: ReviewStatus[] = ["PENDING_APPROVAL", "APPROVED", "REJECTED"];

export const ReviewsTab: React.FC = () => {
  const { t } = useTranslation();
  const [status, setStatus] = useState<ReviewStatus>("PENDING_APPROVAL");
  const [page, setPage] = useState(0);
  const [pending, setPending] = useState<{ item: AdminReview; action: "reject" | "reply" }>();
  const params = { status, page, size: PAGE_SIZE };
  const { data, isError, refetch } = useQuery({
    queryKey: contentKeys.reviews(params),
    queryFn: () => contentService.getReviews(params),
  });
  const mutation = useApiMutation({
    mutationFn: ({ item, ...input }: ModerateReviewInput & { item: AdminReview }) =>
      contentService.moderateReview(item.review.id, {
        adminReply: item.review.adminReply ?? undefined,
        isPinned: item.review.isPinned,
        ...input,
      }),
    successMessage: t("content.saveSuccess"),
    invalidateKeys: [contentKeys.all],
    onSuccess: () => setPending(undefined),
  });

  return (
    <div className="space-y-4">
      <PillTabs
        label={t("content.tabs.reviews")}
        value={status}
        onChange={(next) => {
          setStatus(next);
          setPage(0);
        }}
        tabs={REVIEW_STATUSES.map((key) => ({ key, label: t(`content.review.status.${key}`) }))}
      />
      {isError && <ErrorState onRetry={() => refetch()} />}
      {data?.content.length === 0 && <EmptyState description={t("common.empty")} />}
      <ul className="space-y-3">
        {data?.content.map((item) => (
          <li key={item.review.id} className="space-y-2 rounded-lg border border-line p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-medium">
                {item.review.customerName} · {item.customerPhone}
              </p>
              <span className="text-xs text-ink-muted">{formatDateTime(item.review.createdAt)}</span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <Rating score={item.review.rating} />
              {item.productName}
              {item.review.isPinned && <Badge variant="accent">{t("content.review.pinned")}</Badge>}
            </div>
            <p className="whitespace-pre-wrap text-sm">{item.review.comment}</p>
            <div className="flex gap-2">
              {item.review.images.map((image) => (
                <a key={image} href={image} target="_blank" rel="noreferrer">
                  <img src={image} alt={t("content.review.image")} className="h-20 w-20 rounded object-cover" />
                </a>
              ))}
            </div>
            {item.review.adminReply && <p className="rounded bg-warm-white p-2 text-sm">{t("content.review.shopReply", { reply: item.review.adminReply })}</p>}
            {item.rejectReason && <p className="text-sm text-danger">{item.rejectReason}</p>}
            <div className="flex flex-wrap gap-2">
              {item.status !== "APPROVED" && (
                <Button size="sm" disabled={mutation.isPending} onClick={() => mutation.mutate({ item, status: "APPROVED" })}>
                  {t("content.review.approve")}
                </Button>
              )}
              {item.status === "APPROVED" && (
                <Button size="sm" variant="secondary" disabled={mutation.isPending} onClick={() => mutation.mutate({ item, status: "APPROVED", isPinned: !item.review.isPinned })}>
                  {t(item.review.isPinned ? "content.review.unpin" : "content.review.pin")}
                </Button>
              )}
              {item.status !== "REJECTED" && (
                <>
                  <Button size="sm" variant="secondary" onClick={() => setPending({ item, action: "reply" })}>
                    {t("content.review.reply")}
                  </Button>
                  <Button size="sm" variant="ghost" className="text-danger" onClick={() => setPending({ item, action: "reject" })}>
                    {t("content.review.reject")}
                  </Button>
                </>
              )}
            </div>
          </li>
        ))}
      </ul>
      {data && data.totalPages > 1 && <Pagination currentPage={page + 1} totalPages={data.totalPages} onPageChange={(next) => setPage(next - 1)} />}
      {pending && (
        <ReasonModal
          title={t(`content.review.${pending.action}`)}
          label={t(pending.action === "reject" ? "content.review.rejectReason" : "content.review.replyContent")}
          maxLength={pending.action === "reject" ? 255 : 1000}
          isDestructive={pending.action === "reject"}
          isSubmitting={mutation.isPending}
          onClose={() => setPending(undefined)}
          onConfirm={(text) =>
            mutation.mutate(
              pending.action === "reject"
                ? { item: pending.item, status: "REJECTED", rejectReason: text, isPinned: false }
                : { item: pending.item, status: pending.item.status, adminReply: text }
            )
          }
        />
      )}
    </div>
  );
};
