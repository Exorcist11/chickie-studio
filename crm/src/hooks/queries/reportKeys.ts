export const reportKeys = {
  all: ["reports"] as const,
  dashboard: () => [...reportKeys.all, "dashboard"] as const,
  actionQueue: (type: string) => [...reportKeys.all, "action-queue", type] as const,
  report: (name: string, params: object) => [...reportKeys.all, name, params] as const,
};
