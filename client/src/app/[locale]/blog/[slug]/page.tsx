import * as React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { RemoteImage } from "@/components/common/RemoteImage";
import { extractHeadings, MarkdownContent } from "@/components/features/content";
import { Breadcrumbs, Container, Footer, Header, ProductCard } from "@/components/ui";
import { getPost } from "@/lib/api/content";
import { formatImageUrl } from "@/lib/api/product";
import { cn } from "@/lib/cn";
import { formatDate } from "@/lib/format";
import { buildPageMetadata, SITE_URL, toJsonLd } from "@/lib/seo";

interface BlogPostPageProps {
  params: Promise<{ locale: string; slug: string }>;
}

export async function generateMetadata({ params }: BlogPostPageProps): Promise<Metadata> {
  const { locale, slug } = await params;
  const detail = await getPost(slug);
  if (!detail) return { robots: { index: false } };
  const { post } = detail;
  return buildPageMetadata({
    locale,
    path: `/blog/${post.slug}`,
    title: `${post.title} | Chickie Studio`,
    description: post.summary,
    image: post.thumbnailUrl && formatImageUrl(post.thumbnailUrl),
    type: "article",
  });
}

export default async function BlogPostPage({ params }: BlogPostPageProps) {
  const { locale, slug } = await params;
  const [t, detail] = await Promise.all([
    getTranslations({ locale, namespace: "blog" }),
    getPost(slug),
  ]);
  if (!detail) notFound();

  const { post, content, products } = detail;
  const headings = extractHeadings(content);
  const jsonLd = toJsonLd({
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.summary,
    image: post.thumbnailUrl && formatImageUrl(post.thumbnailUrl),
    datePublished: post.createdAt,
    dateModified: post.updatedAt,
    mainEntityOfPage: `${SITE_URL}/${locale}/blog/${post.slug}`,
    publisher: { "@type": "Organization", name: "Chickie Studio" },
  });

  return (
    <div className="min-h-screen flex flex-col bg-warm-white text-ink">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
      <Header />
      <main className="flex-1 py-8 md:py-12">
        <Container className="space-y-8">
          <Breadcrumbs
            homeHref={`/${locale}`}
            homeLabel={t("home")}
            items={[{ label: t("breadcrumb"), href: `/${locale}/blog` }, { label: post.title }]}
          />
          <header className="max-w-3xl space-y-3">
            <h1 className="font-serif text-3xl md:text-5xl font-medium leading-tight">{post.title}</h1>
            <p className="text-sm text-ink-muted">
              <time dateTime={post.createdAt}>{formatDate(post.createdAt)}</time>
            </p>
          </header>
          {post.thumbnailUrl && (
            <div className="relative aspect-[21/9] min-h-[200px] w-full rounded-2xl overflow-hidden bg-ivory">
              <RemoteImage src={post.thumbnailUrl} alt={post.title} fill priority sizes="100vw" className="object-cover" />
            </div>
          )}
          <div className={cn("grid grid-cols-1 gap-10 items-start", headings.length > 0 && "lg:grid-cols-[240px_minmax(0,720px)]")}>
            {headings.length > 0 && (
              <nav aria-label={t("toc")} className="lg:sticky lg:top-28 rounded-2xl bg-ivory/60 border border-line p-5">
                <p className="font-semibold text-sm mb-3">{t("toc")}</p>
                <ol className="space-y-2 text-sm text-ink-muted">
                  {headings.map(({ id, text, level }, index) => (
                    <li key={`${id}-${index}`} className={cn(level === 3 && "pl-4")}>
                      <a href={`#${id}`} className="hover:text-burgundy">{text}</a>
                    </li>
                  ))}
                </ol>
              </nav>
            )}
            <article className="min-w-0 max-w-3xl">
              <MarkdownContent content={content} />
            </article>
          </div>
          {products.length > 0 && (
            <section className="space-y-5 border-t border-line pt-8">
              <h2 className="font-serif text-2xl font-medium">{t("relatedProducts")}</h2>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4 md:gap-6">
                {products.map((product) => (
                  <ProductCard
                    key={product.id}
                    id={product.id}
                    name={product.name}
                    slug={product.slug}
                    pillar={product.type}
                    imageUrl={formatImageUrl(product.thumbnailUrl)}
                    price={product.rentalPrice}
                  />
                ))}
              </div>
            </section>
          )}
        </Container>
      </main>
      <Footer />
    </div>
  );
}
