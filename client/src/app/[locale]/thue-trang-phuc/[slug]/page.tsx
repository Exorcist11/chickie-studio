import { getTranslations } from "next-intl/server";
import * as React from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getPublicProductDetail } from "@/lib/api/product";
import { buildProductMetadata, getProductPageData } from "@/lib/api/productPage";
import { ProductDetailView } from "@/components/features/products";

interface CostumeDetailPageProps {
  params: Promise<{
    locale: string;
    slug: string;
  }>;
}

export async function generateMetadata({
  params,
}: CostumeDetailPageProps): Promise<Metadata> {
  const { locale, slug } = await params;
  const t = await getTranslations({ locale, namespace: "productMeta" });
  const product = await getPublicProductDetail(slug);

  if (!product) {
    return {
      title: t("costumeNotFound"),
    };
  }

  return buildProductMetadata(
    product,
    locale,
    t("costumeTitle", { name: product.name }),
    t("costumeDesc", { name: product.name })
  );
}

export default async function CostumeDetailPage({ params }: CostumeDetailPageProps) {
  const { locale, slug } = await params;
  const data = await getProductPageData(slug);

  if (!data) {
    notFound();
  }

  return <ProductDetailView {...data} locale={locale} pillarBasePath="/thue-trang-phuc" />;
}
