import * as React from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getPublicProductDetail } from "@/lib/api/product";
import { buildProductMetadata, getProductPageData } from "@/lib/api/productPage";
import { ProductDetailView } from "@/components/features/products";

interface CostumeDetailPageProps {
  params: {
    locale: string;
    slug: string;
  };
}

export async function generateMetadata({
  params,
}: CostumeDetailPageProps): Promise<Metadata> {
  const product = await getPublicProductDetail(params.slug);

  if (!product) {
    return {
      title: "Trang Phục Không Tồn Tại | Chickie Studio",
    };
  }

  return buildProductMetadata(
    product,
    params.locale,
    `${product.name} | Thuê Trang Phục Chickie Studio`,
    `Thuê trang phục thiết kế ${product.name} cao cấp, giặt ủi thơm tho, hỗ trợ thử đồ và đổi size tại Chickie Studio.`
  );
}

export default async function CostumeDetailPage({ params }: CostumeDetailPageProps) {
  const data = await getProductPageData(params.slug);

  if (!data) {
    notFound();
  }

  return <ProductDetailView {...data} locale={params.locale} pillarBasePath="/thue-trang-phuc" />;
}
