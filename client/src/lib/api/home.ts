import { HomeFeaturedData } from "@/types/home";
import { DEFAULT_CATEGORIES } from "./category";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";

/**
 * Dữ liệu trang chủ khi không gọi được API. Banner và các bước thuê để trống vì component
 * đã có nội dung mặc định theo ngôn ngữ; không bao giờ tự thêm lời cảm nhận của khách.
 */
export const DEFAULT_HOME_FEATURED: HomeFeaturedData = {
  heroBanners: [],
  categories: DEFAULT_CATEGORIES,
  topProducts: [],
  services: [
    {
      key: "costume",
      title: "Thuê trang phục",
      description: "Đa dạng phong cách, từ dịu dàng nữ tính đến cá tính hiện đại.",
      imageUrl:
        "https://images.unsplash.com/photo-1515372039744-b8f02a3ae446?w=800&auto=format&fit=crop",
      link: "/products?type=costume",
    },
    {
      key: "camera",
      title: "Thuê máy ảnh",
      description: "Thiết bị chuyên nghiệp, đa dạng thương hiệu, phụ kiện đầy đủ.",
      imageUrl:
        "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=800&auto=format&fit=crop",
      link: "/products?type=camera",
    },
    {
      key: "photography",
      title: "Dịch vụ chụp ảnh",
      description: "Các gói chụp đa dạng, concept độc đáo, đội ngũ nhiếp ảnh gia chuyên nghiệp.",
      imageUrl:
        "https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?w=800&auto=format&fit=crop",
      link: "/products?type=photography",
    },
  ],
  rentalSteps: [],
  testimonials: [],
};

export async function getHomeFeaturedData(): Promise<HomeFeaturedData> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/public/home/featured`, {
      next: { revalidate: 60 },
      signal: typeof AbortSignal !== "undefined" && "timeout" in AbortSignal ? AbortSignal.timeout(3000) : undefined,
    });
    if (!res.ok) {
      return DEFAULT_HOME_FEATURED;
    }
    const json = await res.json();
    return json.data || DEFAULT_HOME_FEATURED;
  } catch {
    return DEFAULT_HOME_FEATURED;
  }
}
