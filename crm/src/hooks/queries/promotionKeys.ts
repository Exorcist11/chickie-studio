export const promotionKeys = {
  all: ["promotions"] as const,
  coupons: () => [...promotionKeys.all, "coupons"] as const,
  combos: () => [...promotionKeys.all, "combos"] as const,
};
