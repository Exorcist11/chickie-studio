import { getTranslations } from "next-intl/server";
import * as React from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getPublicProductDetail } from "@/lib/api/product";
import { buildProductMetadata, getProductPageData } from "@/lib/api/productPage";
import { ProductDetailView } from "@/components/features/products";

interface PhotographyDetailPageProps {
  params: Promise<{
    locale: string;
    slug: string;
  }>;
}

export async function generateMetadata({
  params,
}: PhotographyDetailPageProps): Promise<Metadata> {
  const { locale, slug } = await params;
  const t = await getTranslations({ locale, namespace: "productMeta" });
  const product = await getPublicProductDetail(slug);

  if (!product) {
    return {
      title: t("photographyNotFound"),
    };
  }

  return buildProductMetadata(
    product,
    locale,
    t("photographyTitle", { name: product.name }),
    t("photographyDesc", { name: product.name })
  );
}

export default async function PhotographyDetailPage({ params }: PhotographyDetailPageProps) {
  const { locale, slug } = await params;
  const data = await getProductPageData(slug);

  if (!data) {
    notFound();
  }

  return <ProductDetailView {...data} locale={locale} pillarBasePath="/dich-vu-chup" />;
}
