import * as React from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getPublicProductDetail } from "@/lib/api/product";
import { buildProductMetadata, getProductPageData } from "@/lib/api/productPage";
import { ProductDetailView } from "@/components/features/products";

interface CameraDetailPageProps {
  params: Promise<{
    locale: string;
    slug: string;
  }>;
}

export async function generateMetadata({
  params,
}: CameraDetailPageProps): Promise<Metadata> {
  const { locale, slug } = await params;
  const product = await getPublicProductDetail(slug);

  if (!product) {
    return {
      title: "Thiết Bị Không Tồn Tại | Chickie Studio",
    };
  }

  return buildProductMetadata(
    product,
    locale,
    `${product.name} | Thuê Máy Ảnh Chickie Studio`,
    `Thuê máy ảnh ${product.name} chính hãng, test kỹ 100%, đầy đủ 2 pin, sạc và thẻ nhớ tốc độ cao tại Chickie Studio.`
  );
}

export default async function CameraDetailPage({ params }: CameraDetailPageProps) {
  const { locale, slug } = await params;
  const data = await getProductPageData(slug);

  if (!data) {
    notFound();
  }

  return <ProductDetailView {...data} locale={locale} pillarBasePath="/thue-may-anh" />;
}
