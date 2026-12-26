import * as React from "react";
import Link from "next/link";
import {
  Container,
  Section,
  SectionHeading,
  ProductCard,
  Header,
  Footer,
  Rating,
  Badge,
} from "@/components/ui";
import { ChevronRight, CheckCircle } from "lucide-react";
import { formatImageUrl } from "@/lib/api/product";
import { SITE_URL, toJsonLd } from "@/lib/seo";
import type { ProductDetail, ProductListItem } from "@/types/product";
import type { ProductReviews } from "@/types/content";
import { ProductReviewsSection } from "@/components/features/content/ProductReviewsSection";
import { FittingLink } from "@/components/features/fitting/FittingLink";
import {
  LookbookGallery,
  BookingForm,
  StickyBottomCta,
  resolveProductPillar,
  PILLAR_CONFIGS,
  getPillarBasePath,
} from "@/components/features/products";

const NO_REVIEWS: ProductReviews = { averageRating: 0, totalReviews: 0, reviews: [] };

const buildProductJsonLd = (
  product: ProductDetail,
  reviews: ProductReviews,
  url: string
): string =>
  toJsonLd({
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    sku: product.productCode,
    description: product.description,
    image: product.images.map(({ imageUrl }) => formatImageUrl(imageUrl)),
    offers: {
      "@type": "Offer",
      url,
      price: product.rentalPrice,
      priceCurrency: "VND",
      businessFunction: "http://purl.org/goodrelations/v1#LeaseOut",
    },
    // Google không chấp nhận điểm đánh giá khi sản phẩm chưa có đánh giá nào
    aggregateRating:
      reviews.totalReviews > 0
        ? {
            "@type": "AggregateRating",
            ratingValue: reviews.averageRating,
            reviewCount: reviews.totalReviews,
          }
        : undefined,
  });

export interface ProductDetailViewProps {
  product: ProductDetail;
  relatedProducts?: ProductListItem[];
  pillarBasePath?: string;
  reviews?: ProductReviews;
  locale?: string;
}

export const ProductDetailView: React.FC<ProductDetailViewProps> = ({
  product,
  relatedProducts = [],
  pillarBasePath,
  reviews = NO_REVIEWS,
  locale = "vi",
}) => {
  const pillar = resolveProductPillar(product.type, product.categoryName);
  const pillarConfig = PILLAR_CONFIGS[pillar];
  const basePath = pillarBasePath || getPillarBasePath(pillar);

  const formattedPrice = new Intl.NumberFormat("vi-VN").format(product.rentalPrice);
  const formattedDeposit = new Intl.NumberFormat("vi-VN").format(product.depositPrice);

  return (
    <div className="min-h-screen bg-warm-white text-ink flex flex-col justify-between">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: buildProductJsonLd(
            product,
            reviews,
            `${SITE_URL}/${locale}${getPillarBasePath(pillar)}/${product.slug}`
          ),
        }}
      />
      <div>
        <Header favoriteCount={0} currentType={pillar.toLowerCase()} />

        {/* Breadcrumbs */}
        <div className="bg-ivory/50 border-b border-line py-3.5">
          <Container>
            <nav
              aria-label="Breadcrumb"
              className="flex items-center gap-2 text-xs text-ink-muted overflow-x-auto no-scrollbar"
            >
              <Link href="/" className="hover:text-burgundy transition-colors whitespace-nowrap">
                Trang chủ
              </Link>
              <ChevronRight className="w-3.5 h-3.5 text-ink-muted shrink-0" />
              <Link
                href={basePath}
                className="hover:text-burgundy transition-colors whitespace-nowrap font-medium text-ink/80"
              >
                {pillarConfig.pillarBadgeLabel}
              </Link>
              {product.categoryName && (
                <>
                  <ChevronRight className="w-3.5 h-3.5 text-ink-muted shrink-0" />
                  <span className="text-ink-muted whitespace-nowrap">{product.categoryName}</span>
                </>
              )}
              <ChevronRight className="w-3.5 h-3.5 text-ink-muted shrink-0" />
              <span className="text-ink font-medium truncate max-w-[200px] sm:max-w-none">
                {product.name}
              </span>
            </nav>
          </Container>
        </div>

        {/* Main Product Layout */}
        <Section className="py-8 md:py-12">
          <Container>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
              {/* Left Column: Lookbook Gallery (5/12 cols) */}
              <div className="lg:col-span-6 xl:col-span-5 lg:sticky lg:top-24">
                <LookbookGallery
                  productName={product.name}
                  images={product.images}
                />
              </div>

              {/* Right Column: Product Info & Booking Form (7/12 cols) */}
              <div className="lg:col-span-6 xl:col-span-7 space-y-6">
                {/* Header Information */}
                <div className="space-y-3 pb-6 border-b border-line">
                  <div className="flex flex-wrap items-center gap-2">
                    {product.categoryName && (
                      <Badge variant="primary">
                        {product.categoryName}
                      </Badge>
                    )}
                    <span className="text-xs font-mono text-ink-muted">
                      MÃ: {product.productCode}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs text-success font-medium ml-auto">
                      <CheckCircle className="w-3.5 h-3.5" /> {pillarConfig.availabilityLabel}
                    </span>
                  </div>

                  <h1 className="font-serif text-2xl sm:text-3xl md:text-4xl font-semibold text-ink leading-tight">
                    {product.name}
                  </h1>

                  {reviews.totalReviews > 0 && (
                    <Rating
                      score={reviews.averageRating}
                      reviewCount={reviews.totalReviews}
                      showCount={true}
                      size="sm"
                    />
                  )}

                  {/* Price Block */}
                  <div className="pt-2 flex flex-wrap items-baseline gap-3">
                    <div className="flex items-baseline gap-1">
                      <span className="text-3xl font-bold text-burgundy">{formattedPrice}đ</span>
                      <span className="text-sm text-ink-muted">{pillarConfig.priceUnit}</span>
                    </div>

                    <div className="text-xs text-ink-muted bg-ivory px-3 py-1.5 rounded-full border border-line">
                      {pillarConfig.depositBadge(formattedDeposit)}
                    </div>
                  </div>
                </div>

                {/* Highlights / Specs */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  {product.material && (
                    <div className="p-3.5 rounded-xl bg-ivory/50 border border-line space-y-1">
                      <div className="flex items-center gap-1.5 text-ink-muted font-medium">
                        <pillarConfig.specs.materialIcon className="w-3.5 h-3.5 text-burgundy shrink-0" />
                        <span>{pillarConfig.specs.materialLabel}</span>
                      </div>
                      <span className="font-medium text-ink block">{product.material}</span>
                    </div>
                  )}

                  {product.occasion && (
                    <div className="p-3.5 rounded-xl bg-ivory/50 border border-line space-y-1">
                      <div className="flex items-center gap-1.5 text-ink-muted font-medium">
                        <pillarConfig.specs.occasionIcon className="w-3.5 h-3.5 text-burgundy shrink-0" />
                        <span>{pillarConfig.specs.occasionLabel}</span>
                      </div>
                      <span className="font-medium text-ink block">{product.occasion}</span>
                    </div>
                  )}
                </div>

                {/* Description */}
                {product.description && (
                  <div className="space-y-2 text-xs sm:text-sm text-ink-muted leading-relaxed">
                    <h3 className="font-semibold text-ink text-sm">{pillarConfig.descriptionTitle}</h3>
                    <p>{product.description}</p>
                  </div>
                )}

                {/* Integrated Booking Form */}
                <div id="booking-form-section" className="pt-2">
                  <BookingForm
                    productId={product.id}
                    slug={product.slug}
                    productName={product.name}
                    rentalPrice={product.rentalPrice}
                    depositPrice={product.depositPrice}
                    variants={product.variants}
                    pillar={pillar}
                  />
                </div>

                {pillar === "COSTUME" && <FittingLink productId={product.id} />}

                {/* Studio Guarantees */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4 border-t border-line text-xs">
                  {pillarConfig.guarantees.map((g, idx) => {
                    const IconComp = g.icon;
                    return (
                      <div
                        key={idx}
                        className="flex flex-col gap-1 p-3.5 rounded-xl bg-white border border-line shadow-xs"
                      >
                        <div className="flex items-center gap-2 text-ink font-semibold">
                          <IconComp className="w-4 h-4 text-burgundy shrink-0" />
                          <span>{g.title}</span>
                        </div>
                        <p className="text-[11px] text-ink-muted leading-relaxed pl-6">
                          {g.description}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </Container>
        </Section>

        <ProductReviewsSection data={reviews} />

        {/* Similar Products Section */}
        {relatedProducts.length > 0 && (
          <Section className="bg-ivory/30 border-t border-line py-12">
            <Container className="space-y-8">
              <SectionHeading
                title={pillarConfig.relatedHeading.title}
                description={pillarConfig.relatedHeading.description}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {relatedProducts.map((p) => {
                  const relPillar = resolveProductPillar(p.type, p.categoryName);
                  const relBasePath = pillarBasePath || getPillarBasePath(relPillar);
                  return (
                    <ProductCard
                      key={p.id}
                      id={p.id}
                      name={p.name}
                      slug={p.slug}
                      pillar={relPillar}
                      href={`${relBasePath}/${p.slug}`}
                      imageUrl={formatImageUrl(p.thumbnailUrl)}
                      price={p.rentalPrice}
                      colors={[
                        { name: "Tiêu chuẩn", hex: "#641D2B" },
                        { name: "Trắng", hex: "#FFFFFF" },
                      ]}
                    />
                  );
                })}
              </div>
            </Container>
          </Section>
        )}
      </div>

      {/* Sticky CTA for Mobile View */}
      <StickyBottomCta
        rentalPrice={product.rentalPrice}
        depositPrice={product.depositPrice}
        pillar={pillar}
      />

      <Footer />
    </div>
  );
};
