import * as React from "react";
import type { Metadata } from "next";
import { BookOpen } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { PageIntro } from "@/components/common/PageIntro";
import { PostCard } from "@/components/features/content";
import { Container, EmptyState, Footer, Header, Section } from "@/components/ui";
import { Link } from "@/i18n/navigation";
import { getPosts } from "@/lib/api/content";
import { buildPageMetadata } from "@/lib/seo";

interface BlogPageProps {
  params: Promise<{ locale: string }>;
  searchParams?: Promise<{ page?: string }>;
}

const LINK_CLASS = "px-4 py-2 rounded-btn border border-line text-sm font-medium hover:border-burgundy/40";

export async function generateMetadata({ params }: BlogPageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "seo.blog" });
  return buildPageMetadata({ locale, path: "/blog", title: t("title"), description: t("description") });
}

export default async function BlogPage({ params, searchParams }: BlogPageProps) {
  const { locale } = await params;
  const query = await searchParams;
  const currentPage = Math.max(1, Math.floor(Number(query?.page)) || 1);
  const [t, posts] = await Promise.all([
    getTranslations({ locale, namespace: "blog" }),
    getPosts(currentPage - 1),
  ]);

  return (
    <div className="min-h-screen flex flex-col bg-warm-white text-ink">
      <Header />
      <main className="flex-1">
        <PageIntro icon={BookOpen} badge={t("badge")} title={t("title")} description={t("subtitle")} />
        <Section spacing="compact">
          <Container className="space-y-8">
            {posts.content.length === 0 ? (
              <EmptyState title={t("empty")} />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {posts.content.map((post) => (
                  <PostCard key={post.id} post={post} />
                ))}
              </div>
            )}
            {posts.totalPages > 1 && (
              <nav aria-label={t("pagination")} className="flex items-center justify-center gap-4">
                {currentPage > 1 && (
                  <Link href={`/blog?page=${currentPage - 1}`} className={LINK_CLASS}>{t("previous")}</Link>
                )}
                <span className="text-sm text-ink-muted">
                  {t("page", { page: currentPage, total: posts.totalPages })}
                </span>
                {currentPage < posts.totalPages && (
                  <Link href={`/blog?page=${currentPage + 1}`} className={LINK_CLASS}>{t("next")}</Link>
                )}
              </nav>
            )}
          </Container>
        </Section>
      </main>
      <Footer />
    </div>
  );
}
