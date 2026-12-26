export const fittingKeys = {
  all: ["fittings"] as const,
  list: (from: string, to: string) => [...fittingKeys.all, "list", from, to] as const,
};
