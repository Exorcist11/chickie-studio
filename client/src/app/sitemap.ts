import type { MetadataRoute } from "next";
import {
  getPillarBasePath,
  resolveProductPillar,
} from "@/components/features/products/product-pillar.config";
import { getCombos } from "@/lib/api/combo";
import { getLookbooks, getPosts } from "@/lib/api/content";
import { getPublicProducts } from "@/lib/api/product";
import { SITE_URL } from "@/lib/seo";
import { locales } from "@/i18n/navigation";

export const revalidate = 3600;

const MAX_ENTRIES = 1000;
const STATIC_PATHS = [
  "",
  "/products",
  "/thue-trang-phuc",
  "/thue-may-anh",
  "/dich-vu-chup",
  "/combo",
  "/lookbook",
  "/blog",
  "/dat-lich-thu-do",
  "/danh-gia",
  "/tra-cuu-don",
  "/chinh-sach-thue-do",
  "/faq",
  "/gioi-thieu",
  "/lien-he",
];

const toEntries = (path: string, lastModified?: string): MetadataRoute.Sitemap =>
  locales.map((locale) => ({
    url: `${SITE_URL}/${locale}${path}`,
    lastModified,
    alternates: {
      languages: Object.fromEntries(
        locales.map((language) => [language, `${SITE_URL}/${language}${path}`])
      ),
    },
  }));

/** Sitemap động gồm mọi trang công khai ở cả hai ngôn ngữ (CNT-003). */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [products, combos, posts, lookbooks] = await Promise.all([
    getPublicProducts({ size: MAX_ENTRIES }),
    getCombos(),
    getPosts(0, MAX_ENTRIES),
    getLookbooks(),
  ]);

  return [
    ...STATIC_PATHS.flatMap((path) => toEntries(path)),
    ...products.content.flatMap(({ slug, type, categoryName }) =>
      toEntries(`${getPillarBasePath(resolveProductPillar(type, categoryName))}/${slug}`)
    ),
    ...combos.flatMap(({ slug }) => toEntries(`/combo/${slug}`)),
    ...posts.content.flatMap(({ slug, updatedAt }) => toEntries(`/blog/${slug}`, updatedAt)),
    ...lookbooks.flatMap(({ slug }) => toEntries(`/lookbook/${slug}`)),
  ];
}
