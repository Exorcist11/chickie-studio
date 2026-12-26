import { ApiEnvelope, TokenResponseData } from "../types/auth";

class ApiClient {
  private token: string | null =
    typeof window !== "undefined" && typeof localStorage !== "undefined"
      ? localStorage.getItem("chickie_crm_token")
      : null;
  private refreshPromise: Promise<string> | null = null;

  public setToken(token: string | null): void {
    this.token = token;
    if (typeof window !== "undefined" && typeof localStorage !== "undefined") {
      if (token) {
        localStorage.setItem("chickie_crm_token", token);
      } else {
        localStorage.removeItem("chickie_crm_token");
      }
    }
  }

  public getToken(): string | null {
    if (!this.token && typeof window !== "undefined" && typeof localStorage !== "undefined") {
      this.token = localStorage.getItem("chickie_crm_token");
    }
    return this.token;
  }

  /** Nhiều request cùng gặp 401 chỉ làm mới token một lần và cùng chờ kết quả đó. */
  private refreshToken(): Promise<string> {
    if (!this.refreshPromise) {
      this.refreshPromise = this.requestNewToken().finally(() => {
        this.refreshPromise = null;
      });
    }
    return this.refreshPromise;
  }

  private async requestNewToken(): Promise<string> {
    const baseUrl = import.meta.env.VITE_API_URL || "";
    try {
      const response = await fetch(`${baseUrl}/api/public/auth/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
      });
      if (!response.ok) throw new Error("SESSION_EXPIRED");
      const refreshData: ApiEnvelope<TokenResponseData> = await response.json();
      this.setToken(refreshData.data.accessToken);
      return refreshData.data.accessToken;
    } catch (error) {
      this.setToken(null);
      throw error;
    }
  }

  private async send(endpoint: string, options: RequestInit): Promise<Response> {
    const baseUrl = import.meta.env.VITE_API_URL || "";
    const url = endpoint.startsWith("http") ? endpoint : `${baseUrl}${endpoint}`;
    const headers = new Headers(options.headers || {});

    if (!headers.has("Content-Type") && !(options.body instanceof FormData)) {
      headers.set("Content-Type", "application/json");
    }

    const currentToken = this.getToken();
    if (currentToken && !headers.has("Authorization")) {
      headers.set("Authorization", `Bearer ${currentToken}`);
    }

    const config: RequestInit = { ...options, headers, credentials: "include" };
    let response = await fetch(url, config);

    // Xử lý 401 Unauthorized -> Tự động silent refresh
    if (response.status === 401 && !endpoint.includes("/auth/login") && !endpoint.includes("/auth/refresh")) {
      headers.set("Authorization", `Bearer ${await this.refreshToken()}`);
      response = await fetch(url, { ...config, headers });
    }

    if (!response.ok) {
      let errorMessage = `HTTP Error ${response.status}`;
      try {
        const errorJson = await response.json();
        errorMessage = errorJson.message || errorMessage;
      } catch {
        // Fallback to status text
      }
      const error = new Error(errorMessage) as Error & {
        status?: number;
        response?: { status: number; data: { message: string } };
      };
      error.status = response.status;
      error.response = { status: response.status, data: { message: errorMessage } };
      throw error;
    }

    return response;
  }

  public async request<T>(endpoint: string, options: RequestInit = {}): Promise<ApiEnvelope<T>> {
    const response = await this.send(endpoint, options);
    return response.json();
  }

  /** Tải tệp nhị phân (Excel) kèm token đăng nhập. */
  public async download(endpoint: string): Promise<Blob> {
    const response = await this.send(endpoint, { method: "GET" });
    return response.blob();
  }

  public get<T>(endpoint: string, options?: RequestInit): Promise<ApiEnvelope<T>> {
    return this.request<T>(endpoint, { ...options, method: "GET" });
  }

  public post<T>(endpoint: string, body?: unknown, options?: RequestInit): Promise<ApiEnvelope<T>> {
    const formattedBody =
      body instanceof FormData ? body : body ? JSON.stringify(body) : undefined;
    return this.request<T>(endpoint, {
      ...options,
      method: "POST",
      body: formattedBody,
    });
  }

  public put<T>(endpoint: string, body?: unknown, options?: RequestInit): Promise<ApiEnvelope<T>> {
    const formattedBody =
      body instanceof FormData ? body : body ? JSON.stringify(body) : undefined;
    return this.request<T>(endpoint, {
      ...options,
      method: "PUT",
      body: formattedBody,
    });
  }

  public patch<T>(endpoint: string, body?: unknown, options?: RequestInit): Promise<ApiEnvelope<T>> {
    const formattedBody =
      body instanceof FormData ? body : body ? JSON.stringify(body) : undefined;
    return this.request<T>(endpoint, {
      ...options,
      method: "PATCH",
      body: formattedBody,
    });
  }

  public delete<T>(endpoint: string, options?: RequestInit): Promise<ApiEnvelope<T>> {
    return this.request<T>(endpoint, { ...options, method: "DELETE" });
  }
}

export const apiClient = new ApiClient();
