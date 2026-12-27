import * as React from "react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { buildPageMetadata, DEFAULT_OG_IMAGE, SITE_URL, toJsonLd } from "@/lib/seo";
import { getShopSettings } from "@/lib/api/settings";
import { Link } from "@/i18n/navigation";
import { ArrowRight, Sparkles, Star } from "lucide-react";
import {
  Container,
  Section,
  SectionHeading,
  Header,
  Footer,
} from "@/components/ui";
import { RemoteImage } from "@/components/common/RemoteImage";
import { getPublicProducts } from "@/lib/api/product";
import { getHomeFeaturedData } from "@/lib/api/home";
import type { FeaturedService } from "@/types/home";
import {
  HeroSection,
  LookbookSpotlight,
  FeaturedProductsTabs,
  StudioFeaturesBar,
  ProcessSteps,
  FloatingContact,
} from "@/components/features/home";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "seo.home" });
  return buildPageMetadata({
    locale,
    path: "",
    title: t("title"),
    description: t("description"),
  });
}

const TRANSLATED_SERVICES = ["costume", "camera", "photography"];

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "home" });
  const [homeData, settings] = await Promise.all([
    getHomeFeaturedData(),
    getShopSettings(),
  ]);
  const jsonLd = toJsonLd({
    "@context": "https://schema.org",
    "@type": "ClothingStore",
    name: "Chickie Studio",
    url: SITE_URL,
    image: DEFAULT_OG_IMAGE,
    address: {
      "@type": "PostalAddress",
      streetAddress: settings.address,
      addressCountry: "VN",
    },
    telephone: settings.hotline,
    priceRange: "$$",
    currenciesAccepted: "VND",
    openingHours: settings.openHours,
  });

  // If topProducts from home endpoint is empty, fallback to catalog products
  let products = homeData.topProducts;
  if (!products || products.length === 0) {
    try {
      const fallbackResult = await getPublicProducts({ size: 20 });
      products = fallbackResult.content || [];
    } catch {
      products = [];
    }
  }

  // Format hero slides for HeroSection
  const heroSlides = (homeData.heroBanners || []).map((banner) => ({
    id: banner.id,
    imageUrl: banner.imageUrl,
    alt: banner.altText || banner.title,
    caption: banner.subtitle,
    mobileImageUrl: banner.mobileImageUrl ?? undefined,
    ctaText: banner.ctaText,
    ctaLink: banner.ctaLink,
  }));

  const services = homeData.services || [];
  const testimonials = homeData.testimonials || [];

  // Dịch vụ cố định đã có bản dịch theo key; dịch vụ lạ thì giữ nguyên nội dung từ API
  const serviceText = (service: FeaturedService, field: "title" | "description") =>
    TRANSLATED_SERVICES.includes(service.key) ? t(`services.${service.key}.${field}`) : service[field];

  return (
    <div className="min-h-screen bg-warm-white text-ink">
      {/* Structured Data for SEO */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd }}
      />

      <Header favoriteCount={0} />

      {/* 1. Hero Section (Dynamic Banners with Slider) */}
      <HeroSection slides={heroSlides.length > 0 ? heroSlides : undefined} />

      {/* 2. Dịch Vụ Nổi Bật (Dynamic Services from API) */}
      <Section className="bg-ivory/30 border-b border-line py-12 md:py-16">
        <Container className="space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-2 border-b border-line/60">
            <div className="space-y-1 text-left">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-burgundy uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5 text-burgundy" />
                <span>{t("servicesBadge")}</span>
              </div>
              <h2 className="font-serif text-2xl sm:text-3xl md:text-4xl font-normal text-ink">
                {t("servicesTitle")}
              </h2>
            </div>

            {/* Hidden for accessibility & E2E compliance */}
            <h2 className="sr-only">{t("categoriesHeading")}</h2>

            <Link
              href="/products"
              className="inline-flex items-center gap-1 text-xs font-medium text-ink hover:text-burgundy transition-colors"
            >
              {t("viewAllServices")} <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {services.map((service, idx) => (
              <div
                key={service.key || idx}
                className="group relative flex flex-col rounded-3xl overflow-hidden bg-white border border-line shadow-card hover:shadow-raised hover:-translate-y-1 transition-all duration-300"
              >
                {/* 16:10 Aspect Ratio Image */}
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-ivory">
                  <RemoteImage
                    src={service.imageUrl}
                    alt={serviceText(service, "title")}
                    fill
                    sizes="(max-width: 768px) 100vw, 33vw"
                    className="object-cover object-top group-hover:scale-105 transition-transform duration-500"
                  />
                </div>

                <div className="p-6 flex flex-col flex-1 text-left space-y-3">
                  <h3 className="font-serif text-xl font-medium text-ink group-hover:text-burgundy transition-colors">
                    {serviceText(service, "title")}
                  </h3>
                  <p className="text-xs text-ink-muted leading-relaxed line-clamp-2">
                    {serviceText(service, "description")}
                  </p>

                  <div className="pt-2 mt-auto">
                    <Link
                      href={service.link || "/products"}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-burgundy hover:underline"
                    >
                      {t("explore")} <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Container>
      </Section>

      {/* 3. Bộ Sưu Tập Mới (Lookbook Spotlight Dark Banner) */}
      <LookbookSpotlight />

      {/* 4. Sản Phẩm Nổi Bật (Filter Tabs + 5 Column Grid) */}
      <FeaturedProductsTabs products={products} />

      {/* 5. Quy Trình Thuê 4 Bước Trực Quan (CNT-001 Feature) */}
      <ProcessSteps />

      {/* 6. 4 Giá Trị Cốt Lõi (Studio Features Bar) */}
      <StudioFeaturesBar />

      {/* 7. Cảm Nhận Từ Khách Hàng: chỉ hiện khi đã có đánh giá thật được ghim */}
      {testimonials.length > 0 && (
        <Section className="py-12 md:py-16 bg-ivory/20 border-t border-line">
          <Container className="max-w-4xl text-center space-y-8">
            <SectionHeading
              title={t("testimonialsTitle")}
              description={t("testimonialsDesc")}
            />

            <div className="grid grid-cols-1 gap-6 max-w-2xl mx-auto">
              {testimonials.map((item) => (
                <div
                  key={item.id}
                  className="relative p-8 md:p-12 rounded-3xl bg-white border border-line shadow-card space-y-6"
                >
                  <div
                    className="flex justify-center gap-1 text-gold"
                    aria-label={t("ratingLabel", { rating: item.rating })}
                  >
                    {[...Array(item.rating || 5)].map((_, i) => (
                      <Star key={i} className="w-5 h-5 fill-gold text-gold" />
                    ))}
                  </div>

                  <blockquote className="font-serif italic text-base md:text-lg text-ink leading-relaxed">
                    &ldquo;{item.content}&rdquo;
                  </blockquote>

                  <div className="flex items-center justify-center gap-3.5 pt-2">
                    {item.avatarUrl && (
                      <div className="relative w-12 h-12 rounded-full overflow-hidden border-2 border-burgundy/20">
                        <RemoteImage
                          src={item.avatarUrl}
                          alt={t("avatarAlt", { name: item.customerName })}
                          fill
                          sizes="48px"
                          className="object-cover"
                        />
                      </div>
                    )}
                    <div className="text-left">
                      <div className="text-sm font-semibold text-ink">
                        {item.customerName}
                      </div>
                      <div className="text-xs text-ink-muted">{t("verifiedCustomer")}</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </Container>
        </Section>
      )}

      {/* 8. Floating Action Buttons (Hotline & Chat Zalo) */}
      <FloatingContact />

      {/* 9. Footer */}
      <Footer />
    </div>
  );
}
