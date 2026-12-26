import React from "react";
import { useTranslation } from "react-i18next";
import { z } from "zod";
import { FormModal } from "../../../../components/common/FormModal";
import { ImageUrlField } from "../../../../components/common/ImageUrlField";
import { Select } from "../../../../components/ui/Select";
import { Switch } from "../../../../components/ui/Switch";
import { TextArea } from "../../../../components/ui/TextArea";
import { TextField } from "../../../../components/ui/TextField";
import { contentKeys } from "../../../../hooks/queries/contentKeys";
import { useApiMutation } from "../../../../hooks/useApiMutation";
import { useZodForm } from "../../../../hooks/useZodForm";
import { contentService } from "../../../../services/content.service";
import { Lookbook, LookbookInput, LookbookSeason } from "../../../../types/content";
import { optionalText, requiredText } from "../../../../utils/validators";

const SEASONS: LookbookSeason[] = ["SPRING", "SUMMER", "AUTUMN", "WINTER", "GRADUATION"];

const lookbookSchema = z.object({
  title: requiredText(150),
  images: z.array(z.string()).min(1, "validation.image"),
  description: optionalText(5000),
  season: z.string(),
  isActive: z.boolean(),
});

export interface LookbookFormModalProps {
  lookbook?: Lookbook;
  onClose: () => void;
}

export const LookbookFormModal: React.FC<LookbookFormModalProps> = ({ lookbook, onClose }) => {
  const { t } = useTranslation();
  const form = useZodForm(lookbookSchema, {
    title: lookbook?.title ?? "",
    images: lookbook ? [lookbook.coverImageUrl] : [],
    description: lookbook?.description ?? "",
    season: (lookbook?.season ?? "") as string,
    isActive: lookbook?.isActive ?? true,
  });
  const mutation = useApiMutation({
    mutationFn: (data: LookbookInput) =>
      lookbook ? contentService.updateLookbook(lookbook.id, data) : contentService.createLookbook(data),
    successMessage: t("content.saveSuccess"),
    invalidateKeys: [contentKeys.all],
    onSuccess: onClose,
  });

  const handleSubmit = () => {
    const data = form.validate();
    if (!data) return;
    const { images, ...rest } = data;
    mutation.mutate({ ...rest, slug: lookbook?.slug, coverImageUrl: images[0] });
  };

  return (
    <FormModal title={lookbook ? t("content.lookbook.edit") : t("content.lookbook.create")} onClose={onClose} onSubmit={handleSubmit} isSubmitting={mutation.isPending}>
      <TextField label={t("content.lookbook.title")} value={form.values.title} onChange={(e) => form.setValue("title", e.target.value)} error={form.errorOf("title")} />
      <ImageUrlField required label={t("content.lookbook.cover")} value={form.values.images} onChange={(images) => form.setValue("images", images)} error={form.errorOf("images")} />
      <Select
        label={t("content.lookbook.season")}
        value={form.values.season}
        onChange={(e) => form.setValue("season", e.target.value)}
        options={[
          { value: "", label: t("content.lookbook.noSeason") },
          ...SEASONS.map((season) => ({ value: season as string, label: t(`content.lookbook.seasons.${season}`) })),
        ]}
      />
      <TextArea label={t("content.lookbook.description")} rows={4} value={form.values.description} onChange={(e) => form.setValue("description", e.target.value)} error={form.errorOf("description")} />
      <Switch label={t("common.showOnWebsite")} checked={form.values.isActive} onCheckedChange={(isActive) => form.setValue("isActive", isActive)} />
    </FormModal>
  );
};
