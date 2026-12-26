import type { Metadata } from "next";

export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"
).replace(/\/$/, "");

export const DEFAULT_OG_IMAGE =
  "https://images.unsplash.com/photo-1595777457583-95e059d581b8?w=1200&auto=format&fit=crop";

const META_DESCRIPTION_LENGTH = 160;

/** Canonical và hreflang của một trang; `path` không kèm mã ngôn ngữ, ví dụ "/blog". */
export const buildAlternates = (
  locale: string,
  path: string
): Metadata["alternates"] => ({
  canonical: `/${locale}${path}`,
  languages: { vi: `/vi${path}`, en: `/en${path}`, "x-default": `/vi${path}` },
});

interface PageMetadataInput {
  locale: string;
  path: string;
  title: string;
  description?: string;
  image?: string;
  type?: "website" | "article";
}

export function buildPageMetadata({
  locale,
  path,
  title,
  description,
  image = DEFAULT_OG_IMAGE,
  type = "website",
}: PageMetadataInput): Metadata {
  const summary = description?.slice(0, META_DESCRIPTION_LENGTH);
  return {
    title,
    description: summary,
    alternates: buildAlternates(locale, path),
    openGraph: {
      title,
      description: summary,
      url: `/${locale}${path}`,
      siteName: "Chickie Studio",
      images: [{ url: image }],
      locale: locale === "en" ? "en_US" : "vi_VN",
      type,
    },
    twitter: { card: "summary_large_image", title, description: summary, images: [image] },
  };
}

/** Chuỗi JSON-LD an toàn để nhúng trong thẻ script (nội dung do nhân viên nhập có thể chứa "</script>"). */
export const toJsonLd = (data: Record<string, unknown>): string =>
  JSON.stringify(data).replace(/</g, "\\u003c");
