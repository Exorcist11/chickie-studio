import * as React from "react";
import Image, { type ImageProps } from "next/image";
import { API_BASE_URL } from "@/lib/api/http";
import { formatImageUrl } from "@/lib/api/product";

/** Các máy chủ ảnh đã khai báo trong next.config.mjs */
const OPTIMIZED_HOSTS = new Set([
  "images.unsplash.com",
  "chickie-studio-api.donglytravel.io.vn",
  new URL(API_BASE_URL).hostname,
]);

const canOptimize = (url: string): boolean => {
  try {
    return OPTIMIZED_HOSTS.has(new URL(url).hostname);
  } catch {
    return false;
  }
};

export interface RemoteImageProps extends Omit<ImageProps, "src"> {
  src?: string;
}

/** Ảnh do nhân viên nhập trên CRM; ảnh ở máy chủ lạ vẫn hiển thị thay vì làm hỏng cả trang. */
export const RemoteImage: React.FC<RemoteImageProps> = ({ src, alt, ...props }) => {
  const url = formatImageUrl(src);
  return <Image src={url} alt={alt} unoptimized={!canOptimize(url)} {...props} />;
};
