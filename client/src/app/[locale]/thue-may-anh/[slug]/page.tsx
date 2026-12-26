import * as React from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getPublicProductDetail } from "@/lib/api/product";
import { buildProductMetadata, getProductPageData } from "@/lib/api/productPage";
import { ProductDetailView } from "@/components/features/products";

interface CameraDetailPageProps {
  params: {
    locale: string;
    slug: string;
  };
}

export async function generateMetadata({
  params,
}: CameraDetailPageProps): Promise<Metadata> {
  const product = await getPublicProductDetail(params.slug);

  if (!product) {
    return {
      title: "Thiết Bị Không Tồn Tại | Chickie Studio",
    };
  }

  return buildProductMetadata(
    product,
    params.locale,
    `${product.name} | Thuê Máy Ảnh Chickie Studio`,
    `Thuê máy ảnh ${product.name} chính hãng, test kỹ 100%, đầy đủ 2 pin, sạc và thẻ nhớ tốc độ cao tại Chickie Studio.`
  );
}

export default async function CameraDetailPage({ params }: CameraDetailPageProps) {
  const data = await getProductPageData(params.slug);

  if (!data) {
    notFound();
  }

  return <ProductDetailView {...data} locale={params.locale} pillarBasePath="/thue-may-anh" />;
}
