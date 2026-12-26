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
  const product = await getPublicProductDetail(slug);

  if (!product) {
    return {
      title: "Gói Dịch Vụ Không Tồn Tại | Chickie Studio",
    };
  }

  return buildProductMetadata(
    product,
    locale,
    `${product.name} | Dịch Vụ Chụp Ảnh Chickie Studio`,
    `Đăng ký gói chụp ảnh ${product.name} trọn gói, photographer chuyên nghiệp hướng dẫn tạo dáng tận tình tại Chickie Studio.`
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
