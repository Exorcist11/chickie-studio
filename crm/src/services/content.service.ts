import { apiClient } from "./apiClient";
import { toQueryString } from "../utils/queryString";
import { PageResult } from "../types/product";
import {
  AdminReview,
  Banner,
  BannerInput,
  Lookbook,
  LookbookInput,
  LookbookItemInput,
  ModerateReviewInput,
  PostDetail,
  PostInput,
  PostStatus,
  PostSummary,
  ReviewStatus,
} from "../types/content";

const POST_URL = "/api/admin/posts";
const LOOKBOOK_URL = "/api/admin/lookbooks";
const REVIEW_URL = "/api/admin/reviews";
const BANNER_URL = "/api/admin/banners";

export type PostQueryParams = { status?: PostStatus; search?: string; page?: number; size?: number };
export type ReviewQueryParams = { status?: ReviewStatus; page?: number; size?: number };

export const contentService = {
  async getPosts(params: PostQueryParams = {}): Promise<PageResult<PostSummary>> {
    const res = await apiClient.get<PageResult<PostSummary>>(`${POST_URL}${toQueryString(params)}`);
    return res.data;
  },

  async getPost(id: number): Promise<PostDetail> {
    const res = await apiClient.get<PostDetail>(`${POST_URL}/${id}`);
    return res.data;
  },

  async createPost(data: PostInput): Promise<PostDetail> {
    const res = await apiClient.post<PostDetail>(POST_URL, data);
    return res.data;
  },

  async updatePost(id: number, data: PostInput): Promise<PostDetail> {
    const res = await apiClient.put<PostDetail>(`${POST_URL}/${id}`, data);
    return res.data;
  },

  async deletePost(id: number): Promise<void> {
    await apiClient.delete<void>(`${POST_URL}/${id}`);
  },

  async getLookbooks(): Promise<Lookbook[]> {
    const res = await apiClient.get<Lookbook[]>(LOOKBOOK_URL);
    return res.data;
  },

  async getLookbook(id: number): Promise<Lookbook> {
    const res = await apiClient.get<Lookbook>(`${LOOKBOOK_URL}/${id}`);
    return res.data;
  },

  async createLookbook(data: LookbookInput): Promise<Lookbook> {
    const res = await apiClient.post<Lookbook>(LOOKBOOK_URL, data);
    return res.data;
  },

  async updateLookbook(id: number, data: LookbookInput): Promise<Lookbook> {
    const res = await apiClient.put<Lookbook>(`${LOOKBOOK_URL}/${id}`, data);
    return res.data;
  },

  async deleteLookbook(id: number): Promise<void> {
    await apiClient.delete<void>(`${LOOKBOOK_URL}/${id}`);
  },

  async addLookbookItem(id: number, data: LookbookItemInput): Promise<Lookbook> {
    const res = await apiClient.post<Lookbook>(`${LOOKBOOK_URL}/${id}/items`, data);
    return res.data;
  },

  async updateLookbookItem(id: number, itemId: number, data: LookbookItemInput): Promise<Lookbook> {
    const res = await apiClient.put<Lookbook>(`${LOOKBOOK_URL}/${id}/items/${itemId}`, data);
    return res.data;
  },

  async deleteLookbookItem(id: number, itemId: number): Promise<Lookbook> {
    const res = await apiClient.delete<Lookbook>(`${LOOKBOOK_URL}/${id}/items/${itemId}`);
    return res.data;
  },

  async getReviews(params: ReviewQueryParams = {}): Promise<PageResult<AdminReview>> {
    const res = await apiClient.get<PageResult<AdminReview>>(`${REVIEW_URL}${toQueryString(params)}`);
    return res.data;
  },

  async moderateReview(id: number, data: ModerateReviewInput): Promise<AdminReview> {
    const res = await apiClient.patch<AdminReview>(`${REVIEW_URL}/${id}/status`, data);
    return res.data;
  },

  async getBanners(): Promise<Banner[]> {
    const res = await apiClient.get<Banner[]>(BANNER_URL);
    return res.data;
  },

  async createBanner(data: BannerInput): Promise<Banner> {
    const res = await apiClient.post<Banner>(BANNER_URL, data);
    return res.data;
  },

  async updateBanner(id: number, data: BannerInput): Promise<Banner> {
    const res = await apiClient.put<Banner>(`${BANNER_URL}/${id}`, data);
    return res.data;
  },

  async deleteBanner(id: number): Promise<void> {
    await apiClient.delete<void>(`${BANNER_URL}/${id}`);
  },
};
