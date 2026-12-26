import { getTranslations } from "next-intl/server";
import * as React from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getPublicProductDetail } from "@/lib/api/product";
import { buildProductMetadata, getProductPageData } from "@/lib/api/productPage";
import {
  ProductDetailView,
  resolveProductPillar,
  getPillarConfig,
} from "@/components/features/products";

interface ProductDetailPageProps {
  params: Promise<{
    locale: string;
    slug: string;
  }>;
}

export async function generateMetadata({
  params,
}: ProductDetailPageProps): Promise<Metadata> {
  const { locale, slug } = await params;
  const t = await getTranslations({ locale, namespace: "productMeta" });
  const product = await getPublicProductDetail(slug);

  if (!product) {
    return {
      title: t("productNotFound"),
    };
  }

  const pillar = resolveProductPillar(product.type, product.categoryName);
  const pillarConfig = getPillarConfig(
    pillar,
    await getTranslations({ locale, namespace: "pillar" })
  );

  return buildProductMetadata(
    product,
    locale,
    `${product.name} | Chickie Studio`,
    t("productDesc", { type: pillarConfig.pillarBadgeLabel, name: product.name })
  );
}

export default async function ProductDetailPage({ params }: ProductDetailPageProps) {
  const { locale, slug } = await params;
  const data = await getProductPageData(slug);

  if (!data) {
    notFound();
  }

  return <ProductDetailView {...data} locale={locale} />;
}
