export const contentKeys = {
  all: ["content"] as const,
  posts: (params: object = {}) => [...contentKeys.all, "posts", params] as const,
  post: (id: number) => [...contentKeys.all, "post", id] as const,
  lookbooks: () => [...contentKeys.all, "lookbooks"] as const,
  lookbook: (id: number) => [...contentKeys.all, "lookbook", id] as const,
  reviews: (params: object = {}) => [...contentKeys.all, "reviews", params] as const,
  banners: () => [...contentKeys.all, "banners"] as const,
};
