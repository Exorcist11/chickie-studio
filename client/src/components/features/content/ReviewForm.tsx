"use client";

import * as React from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, Star } from "lucide-react";
import { useTranslations } from "next-intl";
import { z } from "zod";
import { Button, ImageUploader, Select, Textarea, TextField } from "@/components/ui";
import type { UploadedFile } from "@/components/ui";
import { VIETNAM_PHONE_REGEX } from "@/components/features/products/BookingForm/booking.schema";
import { trackBooking } from "@/lib/api/booking";
import { createReview } from "@/lib/api/content";
import { getApiErrorMessage } from "@/lib/api/http";
import { uploadImage } from "@/lib/api/upload";
import { cn } from "@/lib/cn";
import { BookingItemResponse } from "@/types/booking";

const MAX_IMAGES = 5;
const MIN_COMMENT_LENGTH = 10;
const MAX_COMMENT_LENGTH = 2000;
const STARS = [1, 2, 3, 4, 5];

const createReviewSchema = (t: (key: string) => string) =>
  z.object({
    bookingCode: z.string().trim().min(1, t("codeRequired")),
    phone: z
      .string()
      .transform((value) => value.replace(/\s+/g, ""))
      .pipe(z.string().regex(VIETNAM_PHONE_REGEX, t("phoneInvalid"))),
    rating: z.number().min(1, t("ratingRequired")).max(5),
    productId: z.string(),
    comment: z.string().trim().min(MIN_COMMENT_LENGTH, t("commentTooShort")).max(MAX_COMMENT_LENGTH),
  });

type ReviewSchema = ReturnType<typeof createReviewSchema>;

export interface ReviewFormProps {
  initialCode?: string;
}

const uniqueProducts = (items: BookingItemResponse[]) =>
  items.filter(
    (item, index) =>
      item.productId && items.findIndex(({ productId }) => productId === item.productId) === index
  );

/** Khách đánh giá sau khi đơn đã hoàn tất; đánh giá chờ duyệt trước khi hiển thị (CNT-006). */
export const ReviewForm: React.FC<ReviewFormProps> = ({ initialCode = "" }) => {
  const t = useTranslations("review.form");
  const [images, setImages] = React.useState<UploadedFile[]>([]);
  const [products, setProducts] = React.useState<BookingItemResponse[]>([]);
  const [isSubmitted, setIsSubmitted] = React.useState(false);
  const [submitError, setSubmitError] = React.useState("");
  const {
    register,
    control,
    handleSubmit,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<z.input<ReviewSchema>, unknown, z.output<ReviewSchema>>({
    resolver: zodResolver(createReviewSchema(t)),
    defaultValues: { bookingCode: initialCode, phone: "", rating: 0, productId: "", comment: "" },
  });

  /** Đơn nhiều món thì cho khách chọn món muốn đánh giá. */
  const loadProducts = async () => {
    const { bookingCode, phone } = getValues();
    if (!bookingCode.trim() || !VIETNAM_PHONE_REGEX.test(phone.replace(/\s+/g, ""))) return;
    try {
      setProducts(uniqueProducts((await trackBooking({ bookingCode, phone })).items));
    } catch {
      // Sai mã đơn hoặc số điện thoại sẽ được báo khi khách gửi đánh giá
      setProducts([]);
    }
  };

  const onSubmit = async ({ productId, ...values }: z.output<ReviewSchema>) => {
    setSubmitError("");
    try {
      const files = images.flatMap(({ file }) => (file ? [file] : []));
      await createReview({
        ...values,
        productId: productId ? Number(productId) : undefined,
        images: await Promise.all(files.map(uploadImage)),
      });
      setIsSubmitted(true);
    } catch (error) {
      setSubmitError(getApiErrorMessage(error, t("submitError")));
    }
  };

  if (isSubmitted) {
    return (
      <div role="status" className="rounded-2xl bg-white border border-line p-8 shadow-card text-center space-y-3">
        <CheckCircle2 className="w-12 h-12 mx-auto text-success" aria-hidden="true" />
        <h2 className="font-serif text-2xl text-ink">{t("successTitle")}</h2>
        <p className="text-sm text-ink-muted">{t("successDesc")}</p>
      </div>
    );
  }

  const codeField = register("bookingCode", { onBlur: loadProducts });
  const phoneField = register("phone", { onBlur: loadProducts });

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      className="rounded-2xl bg-white border border-line p-5 sm:p-8 shadow-card space-y-5"
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <TextField label={t("code")} required error={errors.bookingCode?.message} {...codeField} />
        <TextField label={t("phone")} type="tel" required error={errors.phone?.message} {...phoneField} />
      </div>
      {products.length > 1 && (
        <Select
          label={t("product")}
          options={products.map(({ productId, productName }) => ({
            value: productId as number,
            label: productName,
          }))}
          {...register("productId")}
        />
      )}
      <Controller
        control={control}
        name="rating"
        render={({ field }) => (
          <div className="space-y-1.5">
            <div role="radiogroup" aria-label={t("rating")} className="flex items-center gap-1">
              {STARS.map((star) => (
                <button
                  key={star}
                  type="button"
                  role="radio"
                  aria-checked={field.value === star}
                  aria-label={t("stars", { count: star })}
                  onClick={() => field.onChange(star)}
                  className="p-1.5 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy"
                >
                  <Star className={cn("w-8 h-8", star <= field.value ? "fill-gold text-gold" : "text-line")} aria-hidden="true" />
                </button>
              ))}
            </div>
            {errors.rating && <p role="alert" className="text-xs text-danger">{errors.rating.message}</p>}
          </div>
        )}
      />
      <Textarea label={t("comment")} required showCount maxLength={MAX_COMMENT_LENGTH} rows={5} error={errors.comment?.message} {...register("comment")} />
      <ImageUploader label={t("images")} hint={t("imagesHint")} maxCount={MAX_IMAGES} fileList={images} onChange={setImages} />
      {submitError && <p role="alert" className="text-sm text-danger">{submitError}</p>}
      <Button type="submit" className="w-full" isLoading={isSubmitting}>{t("submit")}</Button>
    </form>
  );
};
