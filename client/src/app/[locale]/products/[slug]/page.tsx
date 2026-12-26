import * as React from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getPublicProductDetail } from "@/lib/api/product";
import { buildProductMetadata, getProductPageData } from "@/lib/api/productPage";
import {
  ProductDetailView,
  resolveProductPillar,
  PILLAR_CONFIGS,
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
  const product = await getPublicProductDetail(slug);

  if (!product) {
    return {
      title: "Sản Phẩm Không Tồn Tại | Chickie Studio",
    };
  }

  const pillar = resolveProductPillar(product.type, product.categoryName);
  const pillarConfig = PILLAR_CONFIGS[pillar];

  return buildProductMetadata(
    product,
    locale,
    `${product.name} | Chickie Studio`,
    `${pillarConfig.pillarBadgeLabel}: ${product.name} chất lượng cao, phục vụ chụp ảnh kỷ yếu, du lịch, sự kiện tại Chickie Studio.`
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
