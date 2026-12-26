import React from "react";
import { useTranslation } from "react-i18next";
import { z } from "zod";
import { FormModal } from "../../../../components/common/FormModal";
import { ImageUrlField } from "../../../../components/common/ImageUrlField";
import { Switch } from "../../../../components/ui/Switch";
import { TextField } from "../../../../components/ui/TextField";
import { contentKeys } from "../../../../hooks/queries/contentKeys";
import { useApiMutation } from "../../../../hooks/useApiMutation";
import { useZodForm } from "../../../../hooks/useZodForm";
import { contentService } from "../../../../services/content.service";
import { Banner, BannerInput } from "../../../../types/content";
import { optionalText, requiredText } from "../../../../utils/validators";

const DATETIME_INPUT_LENGTH = 16;

const bannerSchema = z
  .object({
    title: requiredText(150),
    subtitle: optionalText(255),
    desktopImages: z.array(z.string()).min(1, "validation.image"),
    mobileImages: z.array(z.string()),
    ctaText: optionalText(50),
    ctaLink: optionalText(255).refine((link) => !link || /^(\/|https?:\/\/)/.test(link), "validation.url"),
    sortOrder: z.number().int("validation.integer"),
    startDate: z.string(),
    endDate: z.string(),
    isActive: z.boolean(),
  })
  .refine((banner) => !banner.startDate || !banner.endDate || banner.endDate > banner.startDate, {
    path: ["endDate"],
    message: "validation.endAfterStart",
  });

export interface BannerFormModalProps {
  banner?: Banner;
  onClose: () => void;
}

export const BannerFormModal: React.FC<BannerFormModalProps> = ({ banner, onClose }) => {
  const { t } = useTranslation();
  const form = useZodForm(bannerSchema, {
    title: banner?.title ?? "",
    subtitle: banner?.subtitle ?? "",
    desktopImages: banner ? [banner.desktopImageUrl] : [],
    mobileImages: banner?.mobileImageUrl ? [banner.mobileImageUrl] : [],
    ctaText: banner?.ctaText ?? "",
    ctaLink: banner?.ctaLink ?? "",
    sortOrder: banner?.sortOrder ?? 0,
    startDate: banner?.startDate?.slice(0, DATETIME_INPUT_LENGTH) ?? "",
    endDate: banner?.endDate?.slice(0, DATETIME_INPUT_LENGTH) ?? "",
    isActive: banner?.isActive ?? true,
  });
  const mutation = useApiMutation({
    mutationFn: (data: BannerInput) => (banner ? contentService.updateBanner(banner.id, data) : contentService.createBanner(data)),
    successMessage: t("content.saveSuccess"),
    invalidateKeys: [contentKeys.banners()],
    onSuccess: onClose,
  });

  const handleSubmit = () => {
    const data = form.validate();
    if (!data) return;
    const { desktopImages, mobileImages, startDate, endDate, ...rest } = data;
    mutation.mutate({
      ...rest,
      desktopImageUrl: desktopImages[0],
      mobileImageUrl: mobileImages[0] ?? null,
      startDate: startDate || null,
      endDate: endDate || null,
    });
  };

  return (
    <FormModal title={banner ? t("content.banner.edit") : t("content.banner.create")} maxWidth="xl" onClose={onClose} onSubmit={handleSubmit} isSubmitting={mutation.isPending}>
      <TextField label={t("content.banner.title")} value={form.values.title} onChange={(e) => form.setValue("title", e.target.value)} error={form.errorOf("title")} />
      <TextField label={t("content.banner.subtitle")} value={form.values.subtitle} onChange={(e) => form.setValue("subtitle", e.target.value)} error={form.errorOf("subtitle")} />
      <div className="grid gap-4 sm:grid-cols-2">
        <ImageUrlField required label={t("content.banner.desktopImage")} value={form.values.desktopImages} onChange={(images) => form.setValue("desktopImages", images)} error={form.errorOf("desktopImages")} />
        <ImageUrlField label={t("content.banner.mobileImage")} value={form.values.mobileImages} onChange={(images) => form.setValue("mobileImages", images)} />
        <TextField label={t("content.banner.ctaText")} value={form.values.ctaText} onChange={(e) => form.setValue("ctaText", e.target.value)} error={form.errorOf("ctaText")} />
        <TextField label={t("content.banner.ctaLink")} placeholder="/thue-trang-phuc" value={form.values.ctaLink} onChange={(e) => form.setValue("ctaLink", e.target.value)} error={form.errorOf("ctaLink")} />
        <TextField type="datetime-local" label={t("content.banner.startDate")} value={form.values.startDate} onChange={(e) => form.setValue("startDate", e.target.value)} />
        <TextField type="datetime-local" label={t("content.banner.endDate")} value={form.values.endDate} onChange={(e) => form.setValue("endDate", e.target.value)} error={form.errorOf("endDate")} />
        <TextField type="number" label={t("content.sortOrder")} value={form.values.sortOrder} onChange={(e) => form.setValue("sortOrder", Number(e.target.value))} error={form.errorOf("sortOrder")} />
      </div>
      <Switch label={t("common.showOnWebsite")} checked={form.values.isActive} onCheckedChange={(isActive) => form.setValue("isActive", isActive)} />
    </FormModal>
  );
};
