export const customerKeys = {
  all: ["customers"] as const,
  list: (params: object) => [...customerKeys.all, "list", params] as const,
  detail: (id: number) => [...customerKeys.all, "detail", id] as const,
  notes: (id: number) => [...customerKeys.all, "notes", id] as const,
};
