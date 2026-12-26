export const laundryKeys = {
  all: ["laundry"] as const,
  queue: (params: object) => [...laundryKeys.all, "queue", params] as const,
  summary: () => [...laundryKeys.all, "summary"] as const,
};
