import { ProductListItem } from "./product";

export interface PostSummary {
  id: number;
  title: string;
  slug: string;
  thumbnailUrl?: string;
  summary?: string;
  viewsCount: number;
  authorName?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PostDetail {
  post: PostSummary;
  content: string;
  products: ProductListItem[];
}

export interface LookbookHotspot {
  x: number;
  y: number;
  productId: number;
  productName: string;
  productSlug: string;
  thumbnailUrl?: string;
  rentalPrice: number;
}

export interface LookbookItem {
  id: number;
  imageUrl: string;
  caption?: string;
  sortOrder: number;
  hotspots: LookbookHotspot[];
}

export interface Lookbook {
  id: number;
  title: string;
  slug: string;
  coverImageUrl?: string;
  description?: string;
  season?: string;
  itemCount: number;
  items: LookbookItem[];
}

export interface Review {
  id: number;
  customerName: string;
  rating: number;
  comment: string;
  images: string[];
  adminReply?: string;
  isPinned?: boolean;
  createdAt: string;
}

export interface ProductReviews {
  averageRating: number;
  totalReviews: number;
  reviews: Review[];
}

export interface CreateReviewRequest {
  bookingCode: string;
  phone: string;
  productId?: number;
  rating: number;
  comment: string;
  images: string[];
}
