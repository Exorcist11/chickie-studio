import * as React from "react";
import type { Metadata } from "next";
import { CalendarCheck } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { PageIntro } from "@/components/common/PageIntro";
import { FittingForm } from "@/components/features/fitting";
import { Container, Footer, Header, Section } from "@/components/ui";
import { getPublicProducts } from "@/lib/api/product";
import { buildPageMetadata } from "@/lib/seo";

const WISHLIST_PRODUCT_LIMIT = 100;

interface FittingPageProps {
  params: Promise<{ locale: string }>;
  searchParams?: Promise<{ product?: string }>;
}

export async function generateMetadata({ params }: FittingPageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "seo.fitting" });
  return buildPageMetadata({ locale, path: "/dat-lich-thu-do", title: t("title"), description: t("description") });
}

export default async function FittingPage({ params, searchParams }: FittingPageProps) {
  const { locale } = await params;
  const query = await searchParams;
  const [t, products] = await Promise.all([
    getTranslations({ locale, namespace: "fitting" }),
    getPublicProducts({ type: "costume", size: WISHLIST_PRODUCT_LIMIT }),
  ]);

  return (
    <div className="min-h-screen flex flex-col bg-warm-white text-ink">
      <Header />
      <main className="flex-1">
        <PageIntro icon={CalendarCheck} badge={t("badge")} title={t("title")} description={t("subtitle")} />
        <Section spacing="compact">
          <Container className="max-w-3xl">
            <FittingForm products={products.content} initialProductId={Number(query?.product) || undefined} />
          </Container>
        </Section>
      </main>
      <Footer />
    </div>
  );
}
