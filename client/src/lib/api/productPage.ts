import type { Metadata } from "next";
import {
  getPillarBasePath,
  resolveProductPillar,
} from "@/components/features/products/product-pillar.config";
import { buildPageMetadata } from "@/lib/seo";
import type { ProductDetail, ProductListItem } from "@/types/product";
import type { ProductReviews } from "@/types/content";
import { getProductReviews } from "./content";
import { formatImageUrl, getPublicProductDetail, getPublicProducts } from "./product";

const RELATED_LIMIT = 3;

export interface ProductPageData {
  product: ProductDetail;
  relatedProducts: ProductListItem[];
  reviews: ProductReviews;
}

/** Dữ liệu chung cho mọi trang chi tiết sản phẩm; null khi sản phẩm không tồn tại. */
export async function getProductPageData(slug: string): Promise<ProductPageData | null> {
  const product = await getPublicProductDetail(slug);
  if (!product) return null;

  const [related, reviews] = await Promise.all([
    getPublicProducts({
      categoryId: product.categoryId,
      type: resolveProductPillar(product.type, product.categoryName),
      // Lấy dư một món vì danh sách có thể chứa chính sản phẩm đang xem
      size: RELATED_LIMIT + 1,
    }),
    getProductReviews(product.id),
  ]);

  return {
    product,
    reviews,
    relatedProducts: related.content
      .filter((item) => item.slug !== product.slug)
      .slice(0, RELATED_LIMIT),
  };
}

/**
 * Cùng một sản phẩm mở được từ nhiều đường dẫn (/products, /lookbook, trang trụ cột)
 * nên canonical luôn trỏ về trang của trụ cột để không bị tính trùng nội dung.
 */
export function buildProductMetadata(
  product: ProductDetail,
  locale: string,
  title: string,
  fallbackDescription: string
): Metadata {
  const basePath = getPillarBasePath(
    resolveProductPillar(product.type, product.categoryName)
  );
  const thumbnail = product.images.find(({ isThumbnail }) => isThumbnail) ?? product.images[0];
  return buildPageMetadata({
    locale,
    path: `${basePath}/${product.slug}`,
    title,
    description: product.description || fallbackDescription,
    image: thumbnail && formatImageUrl(thumbnail.imageUrl),
  });
}
