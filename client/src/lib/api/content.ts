import {
  CreateReviewRequest,
  Lookbook,
  PostDetail,
  PostSummary,
  ProductReviews,
  Review,
} from "@/types/content";
import { PageResult } from "@/types/product";
import { apiPost, readPublicData } from "./http";

const EMPTY_REVIEWS: ProductReviews = {
  averageRating: 0,
  totalReviews: 0,
  reviews: [],
};

export async function getPosts(page = 0, size = 9): Promise<PageResult<PostSummary>> {
  const result = await readPublicData<PageResult<PostSummary>>(
    `/api/public/posts?page=${page}&size=${size}`
  );
  return result ?? { content: [], totalElements: 0, totalPages: 0, size, number: page };
}

export function getPost(slug: string): Promise<PostDetail | null> {
  return readPublicData(`/api/public/posts/${encodeURIComponent(slug)}`);
}

export async function getLookbooks(): Promise<Lookbook[]> {
  return (await readPublicData<Lookbook[]>("/api/public/lookbooks")) ?? [];
}

export function getLookbook(slug: string): Promise<Lookbook | null> {
  return readPublicData(`/api/public/lookbooks/${encodeURIComponent(slug)}`);
}

export async function getProductReviews(productId: number): Promise<ProductReviews> {
  return (
    (await readPublicData<ProductReviews>(
      `/api/public/products/${productId}/reviews`
    )) ?? EMPTY_REVIEWS
  );
}

export function createReview(request: CreateReviewRequest): Promise<Review> {
  return apiPost("/api/public/reviews", request);
}
