import React from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { z } from "zod";
import { FormModal } from "../../../../components/common/FormModal";
import { ImageUrlField } from "../../../../components/common/ImageUrlField";
import { ProductPicker } from "../../../../components/common/ProductPicker";
import { Select } from "../../../../components/ui/Select";
import { TextArea } from "../../../../components/ui/TextArea";
import { TextField } from "../../../../components/ui/TextField";
import { contentKeys } from "../../../../hooks/queries/contentKeys";
import { useApiMutation } from "../../../../hooks/useApiMutation";
import { useZodForm } from "../../../../hooks/useZodForm";
import { contentService } from "../../../../services/content.service";
import { PostDetail, PostInput, PostStatus } from "../../../../types/content";
import { requiredText } from "../../../../utils/validators";

const MAX_PRODUCTS = 6;
const POST_STATUSES: PostStatus[] = ["DRAFT", "PUBLISHED", "ARCHIVED"];

const postSchema = z.object({
  title: requiredText(255),
  images: z.array(z.string()).min(1, "validation.image"),
  summary: requiredText(500),
  content: requiredText(100_000),
  status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]),
  products: z.array(z.object({ id: z.number(), name: z.string() })),
});

const PostForm: React.FC<{ detail?: PostDetail; onClose: () => void }> = ({ detail, onClose }) => {
  const { t } = useTranslation();
  const form = useZodForm(postSchema, {
    title: detail?.post.title ?? "",
    images: detail ? [detail.post.thumbnailUrl] : [],
    summary: detail?.post.summary ?? "",
    content: detail?.content ?? "",
    status: (detail?.post.status ?? "DRAFT") as PostStatus,
    products: (detail?.products ?? []).map(({ id, name }) => ({ id, name })),
  });
  const mutation = useApiMutation({
    mutationFn: (data: PostInput) => (detail ? contentService.updatePost(detail.post.id, data) : contentService.createPost(data)),
    successMessage: t("content.saveSuccess"),
    invalidateKeys: [contentKeys.all],
    onSuccess: onClose,
  });

  const handleSubmit = () => {
    const data = form.validate();
    if (!data) return;
    const { images, products, ...rest } = data;
    mutation.mutate({ ...rest, slug: detail?.post.slug, thumbnailUrl: images[0], productIds: products.map((product) => product.id) });
  };

  return (
    <FormModal title={detail ? t("content.post.edit") : t("content.post.create")} maxWidth="2xl" onClose={onClose} onSubmit={handleSubmit} isSubmitting={mutation.isPending}>
      <TextField label={t("content.post.title")} value={form.values.title} onChange={(e) => form.setValue("title", e.target.value)} error={form.errorOf("title")} />
      <ImageUrlField required label={t("content.post.thumbnail")} value={form.values.images} onChange={(images) => form.setValue("images", images)} error={form.errorOf("images")} />
      <TextArea label={t("content.post.summary")} hint={t("content.post.summaryHint")} rows={2} value={form.values.summary} onChange={(e) => form.setValue("summary", e.target.value)} error={form.errorOf("summary")} />
      <TextArea label={t("content.post.content")} hint={t("content.post.contentHint")} rows={14} value={form.values.content} onChange={(e) => form.setValue("content", e.target.value)} error={form.errorOf("content")} />
      <ProductPicker label={t("content.post.products")} value={form.values.products} maxCount={MAX_PRODUCTS} onChange={(products) => form.setValue("products", products)} />
      <Select
        label={t("common.status")}
        value={form.values.status}
        onChange={(e) => form.setValue("status", e.target.value as PostStatus)}
        options={POST_STATUSES.map((status) => ({ value: status, label: t(`content.post.status.${status}`) }))}
      />
    </FormModal>
  );
};

export interface PostFormModalProps {
  postId?: number;
  onClose: () => void;
}

/** Soạn bài viết blog; khi sửa thì tải nội dung đầy đủ trước rồi mới dựng form. */
export const PostFormModal: React.FC<PostFormModalProps> = ({ postId, onClose }) => {
  const { data } = useQuery({
    queryKey: contentKeys.post(postId ?? 0),
    queryFn: () => contentService.getPost(postId as number),
    enabled: postId !== undefined,
  });

  if (postId !== undefined && !data) return null;
  return <PostForm detail={postId === undefined ? undefined : data} onClose={onClose} />;
};
