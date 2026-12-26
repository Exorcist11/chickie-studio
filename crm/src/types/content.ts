export type PostStatus = "DRAFT" | "PUBLISHED" | "ARCHIVED";

export type PostSummary = {
  id: number;
  title: string;
  slug: string;
  thumbnailUrl: string;
  summary: string;
  status: PostStatus;
  viewsCount: number;
  authorName?: string | null;
  createdAt: string;
  updatedAt: string;
};

export type PostDetail = {
  post: PostSummary;
  content: string;
  products: { id: number; name: string }[];
};

export type PostInput = {
  title: string;
  slug?: string;
  thumbnailUrl: string;
  summary: string;
  content: string;
  status: PostStatus;
  productIds: number[];
};

export type LookbookSeason = "SPRING" | "SUMMER" | "AUTUMN" | "WINTER" | "GRADUATION";

export type Hotspot = { x: number; y: number; productId: number; productName?: string };

export type LookbookItem = {
  id: number;
  imageUrl: string;
  caption?: string | null;
  sortOrder: number;
  hotspots: Hotspot[];
};

export type Lookbook = {
  id: number;
  title: string;
  slug: string;
  coverImageUrl: string;
  description?: string | null;
  season?: LookbookSeason | null;
  isActive: boolean;
  itemCount: number;
  items?: LookbookItem[] | null;
};

export type LookbookInput = {
  title: string;
  slug?: string;
  coverImageUrl: string;
  description?: string;
  season?: string;
  isActive: boolean;
};

export type LookbookItemInput = {
  imageUrl: string;
  caption?: string;
  sortOrder?: number;
  hotspots: { x: number; y: number; productId: number }[];
};

export type ReviewStatus = "PENDING_APPROVAL" | "APPROVED" | "REJECTED";

export type AdminReview = {
  review: {
    id: number;
    customerName: string;
    rating: number;
    comment: string;
    images: string[];
    adminReply?: string | null;
    isPinned: boolean;
    createdAt: string;
  };
  status: ReviewStatus;
  rejectReason?: string | null;
  customerPhone: string;
  bookingId: number;
  productId: number;
  productName: string;
};

export type ModerateReviewInput = {
  status: ReviewStatus;
  rejectReason?: string;
  adminReply?: string;
  isPinned?: boolean;
};

export type Banner = {
  id: number;
  title: string;
  subtitle?: string | null;
  desktopImageUrl: string;
  mobileImageUrl?: string | null;
  ctaText?: string | null;
  ctaLink?: string | null;
  sortOrder: number;
  isActive: boolean;
  startDate?: string | null;
  endDate?: string | null;
};

export type BannerInput = Omit<Banner, "id">;
