import { apiRequest } from "./http";

/** Tải một ảnh lên máy chủ và trả về đường dẫn "/uploads/images/...". */
export async function uploadImage(file: File): Promise<string> {
  const body = new FormData();
  body.append("file", file);
  const { url } = await apiRequest<{ url: string }>("/api/public/uploads/images", {
    method: "POST",
    body,
  });
  return url;
}
