"use client";

import * as React from "react";
import { Star } from "lucide-react";
import { useTranslations } from "next-intl";
import { Container, Modal, Rating, Section, SectionHeading } from "@/components/ui";
import { RemoteImage } from "@/components/common/RemoteImage";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { formatDate } from "@/lib/format";
import { ProductReviews } from "@/types/content";

const STAR_LEVELS = [5, 4, 3, 2, 1];

export interface ProductReviewsSectionProps {
  data: ProductReviews;
}

export const ProductReviewsSection: React.FC<ProductReviewsSectionProps> = ({ data }) => {
  const t = useTranslations("review");
  const [isPhotoOnly, setIsPhotoOnly] = React.useState(false);
  const [zoomedImage, setZoomedImage] = React.useState("");
  const { reviews, totalReviews, averageRating } = data;
  const visibleReviews = isPhotoOnly ? reviews.filter(({ images }) => images.length > 0) : reviews;

  return (
    <Section spacing="compact" className="border-t border-line">
      <Container className="space-y-6">
        <SectionHeading
          title={t("title")}
          description={totalReviews > 0 ? undefined : t("empty")}
          action={
            <Link href="/danh-gia" className="text-sm font-semibold text-burgundy hover:underline">
              {t("write")}
            </Link>
          }
        />
        {totalReviews > 0 && (
          <>
            <div className="grid grid-cols-1 md:grid-cols-[auto_1fr_auto] gap-6 items-center rounded-2xl bg-white border border-line p-5">
              <div className="text-center">
                <p className="text-4xl font-bold text-burgundy">{averageRating.toFixed(1)}</p>
                <Rating score={averageRating} reviewCount={totalReviews} showCount={false} />
                <p className="text-xs text-ink-muted">{t("count", { count: totalReviews })}</p>
              </div>
              <ul className="space-y-1.5">
                {STAR_LEVELS.map((star) => {
                  const count = reviews.filter(({ rating }) => rating === star).length;
                  return (
                    <li key={star} className="flex items-center gap-2 text-xs text-ink-muted">
                      <span className="inline-flex items-center gap-0.5 w-8">
                        {star}
                        <Star className="w-3 h-3 fill-gold text-gold" aria-hidden="true" />
                      </span>
                      <progress
                        value={count}
                        max={totalReviews}
                        aria-label={t("starShare", { star, count })}
                        className="flex-1 h-2 accent-burgundy"
                      />
                      <span className="w-6 text-right">{count}</span>
                    </li>
                  );
                })}
              </ul>
              <button
                type="button"
                aria-pressed={isPhotoOnly}
                onClick={() => setIsPhotoOnly((current) => !current)}
                className={cn(
                  "px-4 py-2 rounded-full border text-sm transition-colors",
                  isPhotoOnly ? "border-burgundy bg-burgundy text-warm-white" : "border-line text-ink hover:border-burgundy/40"
                )}
              >
                {t("photoOnly")}
              </button>
            </div>
            <ul className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {visibleReviews.map((review) => (
                <li key={review.id} className="rounded-2xl bg-white border border-line p-5 space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-semibold text-sm text-ink">{review.customerName}</span>
                    <time dateTime={review.createdAt} className="text-xs text-ink-muted">
                      {formatDate(review.createdAt)}
                    </time>
                  </div>
                  <Rating score={review.rating} showCount={false} />
                  <p className="text-sm text-ink whitespace-pre-line">{review.comment}</p>
                  {review.images.length > 0 && (
                    <ul className="flex flex-wrap gap-2">
                      {review.images.map((url) => (
                        <li key={url}>
                          <button type="button" aria-label={t("zoom")} onClick={() => setZoomedImage(url)}>
                            <RemoteImage src={url} alt="" width={80} height={80} className="w-20 h-20 rounded-lg object-cover" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                  {review.adminReply && (
                    <div className="rounded-xl bg-ivory p-3 text-sm text-ink-muted">
                      <strong className="block text-xs text-burgundy">{t("shopReply")}</strong>
                      {review.adminReply}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </>
        )}
      </Container>
      <Modal isOpen={Boolean(zoomedImage)} onClose={() => setZoomedImage("")} title={t("photoTitle")} size="lg">
        {zoomedImage && (
          <RemoteImage src={zoomedImage} alt={t("photoTitle")} width={900} height={900} className="w-full h-auto max-h-[60vh] object-contain" />
        )}
      </Modal>
    </Section>
  );
};
