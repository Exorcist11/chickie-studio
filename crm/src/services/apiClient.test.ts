import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { apiClient } from "./apiClient";

const json = (status: number, data: unknown) => new Response(JSON.stringify(data), { status });

describe("apiClient", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock);
    apiClient.setToken("old");
  });

  afterEach(() => {
    fetchMock.mockReset();
    vi.unstubAllGlobals();
    apiClient.setToken(null);
  });

  // Regression: request đầu tiên gặp 401 từng treo vĩnh viễn vì đăng ký chờ sau khi token đã phát
  it("refreshes once and replays every request that met 401", async () => {
    fetchMock.mockImplementation(async (url: string, options: RequestInit) => {
      if (url.includes("/auth/refresh")) return json(200, { data: { accessToken: "new" } });
      const token = new Headers(options.headers).get("Authorization");
      return token === "Bearer new" ? json(200, { data: url }) : json(401, {});
    });

    const results = await Promise.all([apiClient.get("/a"), apiClient.get("/b")]);

    expect(results.map((r) => r.data)).toEqual(["/a", "/b"]);
    expect(fetchMock.mock.calls.filter(([url]) => url.includes("/auth/refresh"))).toHaveLength(1);
    expect(apiClient.getToken()).toBe("new");
  });

  it("clears the token when refresh fails", async () => {
    fetchMock.mockResolvedValue(json(401, {}));

    await expect(apiClient.get("/a")).rejects.toThrow("SESSION_EXPIRED");
    expect(apiClient.getToken()).toBeNull();
  });

  it("surfaces the server message and falls back to the status code", async () => {
    fetchMock.mockResolvedValueOnce(json(409, { message: "Trùng" }));
    await expect(apiClient.put("/a", { x: 1 })).rejects.toMatchObject({ message: "Trùng", status: 409 });

    fetchMock.mockResolvedValueOnce(new Response("oops", { status: 500 }));
    await expect(apiClient.delete("/a")).rejects.toThrow("HTTP Error 500");
  });

  it("downloads files with the login token and leaves FormData headers alone", async () => {
    fetchMock.mockResolvedValueOnce(new Response("PK"));
    expect((await apiClient.download("/file")).size).toBe(2);
    expect(new Headers(fetchMock.mock.calls[0][1].headers).get("Authorization")).toBe("Bearer old");

    fetchMock.mockResolvedValueOnce(json(200, { data: 1 }));
    await apiClient.post("/upload", new FormData());
    expect(new Headers(fetchMock.mock.calls[1][1].headers).has("Content-Type")).toBe(false);
  });
});
