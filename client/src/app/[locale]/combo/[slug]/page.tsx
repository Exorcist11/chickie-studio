import * as React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { RemoteImage } from "@/components/common/RemoteImage";
import { ComboBookingForm } from "@/components/features/combos";
import { Breadcrumbs, Container, Footer, Header } from "@/components/ui";
import { Link } from "@/i18n/navigation";
import { getCombo } from "@/lib/api/combo";
import { formatVnd } from "@/lib/format";
import { buildPageMetadata } from "@/lib/seo";

interface ComboDetailPageProps {
  params: Promise<{ locale: string; slug: string }>;
}

export async function generateMetadata({
  params,
}: ComboDetailPageProps): Promise<Metadata> {
  const { locale, slug } = await params;
  const combo = await getCombo(slug);
  if (!combo) return { robots: { index: false } };
  return buildPageMetadata({
    locale,
    path: `/combo/${combo.slug}`,
    title: `${combo.name} | Chickie Studio`,
    description: combo.description || combo.products.map(({ name }) => name).join(" + "),
    image: combo.imageUrl,
  });
}

export default async function ComboDetailPage({ params }: ComboDetailPageProps) {
  const { locale, slug } = await params;
  const [t, combo] = await Promise.all([
    getTranslations({ locale, namespace: "combo" }),
    getCombo(slug),
  ]);
  if (!combo) notFound();

  return (
    <div className="min-h-screen flex flex-col bg-warm-white text-ink">
      <Header />
      <main className="flex-1 py-8 md:py-12">
        <Container className="space-y-6">
          <Breadcrumbs items={[{ label: t("breadcrumb"), href: `/${locale}/combo` }, { label: combo.name }]} homeHref={`/${locale}`} homeLabel={t("home")} />
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
            <div className="space-y-6">
              <div className="relative aspect-[4/3] rounded-2xl overflow-hidden bg-ivory">
                <RemoteImage
                  src={combo.imageUrl || combo.products[0]?.thumbnailUrl}
                  alt={combo.name}
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover"
                />
              </div>
              <div className="space-y-3">
                <h1 className="font-serif text-3xl md:text-4xl font-medium">{combo.name}</h1>
                <p className="flex flex-wrap items-baseline gap-3">
                  <span className="text-3xl font-bold text-burgundy">{formatVnd(combo.rentalPrice)}</span>
                  <span className="text-sm text-ink-muted">{t("perDay")}</span>
                  {combo.savings > 0 && (
                    <>
                      <s className="text-sm text-ink-muted">{formatVnd(combo.originalPrice)}</s>
                      <span className="px-3 py-1 rounded-full bg-burgundy/10 text-burgundy text-xs font-semibold">
                        {t("save", { amount: formatVnd(combo.savings) })}
                      </span>
                    </>
                  )}
                </p>
                {combo.description && (
                  <p className="text-sm text-ink-muted leading-relaxed whitespace-pre-line">{combo.description}</p>
                )}
              </div>
              <section className="space-y-3">
                <h2 className="font-serif text-xl font-medium">{t("includes")}</h2>
                <ul className="space-y-2">
                  {combo.products.map((product) => (
                    <li key={product.id}>
                      <Link
                        href={`/products/${product.slug}`}
                        className="flex items-center gap-3 p-3 rounded-xl bg-white border border-line hover:border-burgundy/40 transition-colors"
                      >
                        <RemoteImage src={product.thumbnailUrl} alt="" width={56} height={56} className="w-14 h-14 rounded-lg object-cover shrink-0" />
                        <span className="min-w-0 flex-1 text-sm font-medium">{product.name}</span>
                        <s className="text-xs text-ink-muted shrink-0">{formatVnd(product.rentalPrice)}</s>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            </div>
            <ComboBookingForm combo={combo} />
          </div>
        </Container>
      </main>
      <Footer />
    </div>
  );
}
