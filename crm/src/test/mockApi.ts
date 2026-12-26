import { vi } from "vitest";

type RouteHandler = unknown | ((request: { url: URL; body: unknown }) => unknown);

export interface ApiCall {
  method: string;
  path: string;
  search: string;
  body: unknown;
}

/** Giả lập backend ở tầng fetch để test chạy qua cả service và apiClient thật. Khóa: "METHOD /path". */
export const mockApi = (routes: Record<string, RouteHandler>) => {
  const calls: ApiCall[] = [];

  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: string, init: RequestInit = {}) => {
      const url = new URL(input, "http://localhost");
      const method = init.method ?? "GET";
      const body = typeof init.body === "string" ? JSON.parse(init.body) : init.body;
      calls.push({ method, path: url.pathname, search: url.search, body });

      const key = `${method} ${url.pathname}`;
      if (!(key in routes)) {
        return new Response(JSON.stringify({ success: false, message: `Chưa giả lập ${key}` }), { status: 404 });
      }
      const handler = routes[key];
      const data = typeof handler === "function" ? handler({ url, body }) : handler;
      if (data instanceof Response) return data;
      return new Response(JSON.stringify({ success: true, data }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    })
  );

  return {
    calls,
    lastCall: (method: string, path: string) => calls.filter((call) => call.method === method && call.path === path).pop(),
  };
};

export const pageOf = <T>(content: T[]) => ({
  content,
  totalElements: content.length,
  totalPages: 1,
  number: 0,
  size: 10,
});
