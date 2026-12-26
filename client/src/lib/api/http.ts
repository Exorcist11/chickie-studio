export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";

/** Dữ liệu mẫu chỉ dành cho máy phát triển và test; website thật không được hiển thị sản phẩm giả. */
export const isDemoDataEnabled = (): boolean =>
  process.env.NEXT_PUBLIC_DEMO_DATA === "true";

const SERVER_READ_TIMEOUT_MS = 3000;
const DEFAULT_REVALIDATE_SECONDS = 60;

/** Lỗi do máy chủ trả về; `status` bằng 0 khi không kết nối được. */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export async function apiRequest<T>(
  path: string,
  init?: RequestInit
): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE_URL}${path}`, init);
  } catch {
    throw new ApiError("", 0);
  }
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    throw new ApiError(body?.message || "", res.status);
  }
  return body?.data as T;
}

export function apiPost<T>(path: string, payload: unknown): Promise<T> {
  return apiRequest<T>(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

/** Thông báo của máy chủ nếu có, ngược lại dùng câu dự phòng đã dịch. */
export function getApiErrorMessage(error: unknown, fallback: string): string {
  return error instanceof ApiError && error.message ? error.message : fallback;
}

/** Đọc dữ liệu công khai cho Server Component; trả về null khi không có hoặc máy chủ lỗi để trang vẫn hiển thị. */
export async function readPublicData<T>(
  path: string,
  revalidate = DEFAULT_REVALIDATE_SECONDS
): Promise<T | null> {
  try {
    return await apiRequest<T>(path, {
      next: { revalidate },
      signal: AbortSignal.timeout(SERVER_READ_TIMEOUT_MS),
    });
  } catch {
    return null;
  }
}
