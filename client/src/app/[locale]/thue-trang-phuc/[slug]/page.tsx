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
  const product = await getPublicProductDetail(slug);

  if (!product) {
    return {
      title: "Trang Phục Không Tồn Tại | Chickie Studio",
    };
  }

  return buildProductMetadata(
    product,
    locale,
    `${product.name} | Thuê Trang Phục Chickie Studio`,
    `Thuê trang phục thiết kế ${product.name} cao cấp, giặt ủi thơm tho, hỗ trợ thử đồ và đổi size tại Chickie Studio.`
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
