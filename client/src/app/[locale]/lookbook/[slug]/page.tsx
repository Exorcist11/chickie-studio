import * as React from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { ImageHotspot } from "@/components/features/content";
import { ProductDetailView } from "@/components/features/products";
import { Breadcrumbs, Container, Footer, Header } from "@/components/ui";
import { getLookbook } from "@/lib/api/content";
import { formatImageUrl, getPublicProductDetail } from "@/lib/api/product";
import { buildProductMetadata, getProductPageData } from "@/lib/api/productPage";
import { buildPageMetadata } from "@/lib/seo";

interface LookbookDetailPageProps {
  params: Promise<{
    locale: string;
    slug: string;
  }>;
}

export async function generateMetadata({ params }: LookbookDetailPageProps): Promise<Metadata> {
  const { locale, slug } = await params;
  const lookbook = await getLookbook(slug);
  if (lookbook) {
    return buildPageMetadata({
      locale,
      path: `/lookbook/${lookbook.slug}`,
      title: `${lookbook.title} | Lookbook Chickie Studio`,
      description: lookbook.description,
      image: lookbook.coverImageUrl && formatImageUrl(lookbook.coverImageUrl),
    });
  }

  const product = await getPublicProductDetail(slug);
  if (!product) return { title: "Mẫu Lookbook Không Tồn Tại | Chickie Studio" };
  return buildProductMetadata(
    product,
    locale,
    `${product.name} | Lookbook Chickie Studio`,
    `Chi tiết thiết kế và hình ảnh lookbook thực tế của ${product.name} tại Chickie Studio.`
  );
}

/** Đường dẫn dùng chung: ưu tiên bộ ảnh lookbook, nếu không có thì mở sản phẩm cùng slug như trước. */
export default async function LookbookDetailPage({ params }: LookbookDetailPageProps) {
  const { locale, slug } = await params;
  const lookbook = await getLookbook(slug);

  if (!lookbook) {
    const data = await getProductPageData(slug);
    if (!data) notFound();
    return <ProductDetailView {...data} locale={locale} pillarBasePath="/lookbook" />;
  }

  const t = await getTranslations({ locale, namespace: "lookbook" });
  return (
    <div className="min-h-screen flex flex-col bg-warm-white text-ink">
      <Header activeHref="/lookbook" favoriteCount={0} />
      <main className="flex-1 py-8 md:py-12">
        <Container className="space-y-8">
          <Breadcrumbs
            homeHref={`/${locale}`}
            homeLabel={t("home")}
            items={[{ label: t("breadcrumb"), href: `/${locale}/lookbook` }, { label: lookbook.title }]}
          />
          <header className="max-w-2xl space-y-3">
            <h1 className="font-serif text-3xl md:text-5xl font-medium">{lookbook.title}</h1>
            {lookbook.description && (
              <p className="text-sm text-ink-muted leading-relaxed whitespace-pre-line">{lookbook.description}</p>
            )}
            <p className="text-xs text-ink-muted">{t("hint")}</p>
          </header>
          <div className="columns-1 sm:columns-2 lg:columns-3 gap-5">
            {lookbook.items.map((item) => (
              <ImageHotspot key={item.id} item={item} />
            ))}
          </div>
        </Container>
      </main>
      <Footer />
    </div>
  );
}
