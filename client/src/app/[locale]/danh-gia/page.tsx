import * as React from "react";
import type { Metadata } from "next";
import { Star } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { PageIntro } from "@/components/common/PageIntro";
import { ReviewForm } from "@/components/features/content";
import { Container, Footer, Header, Section } from "@/components/ui";
import { buildPageMetadata } from "@/lib/seo";

interface ReviewPageProps {
  params: Promise<{ locale: string }>;
  searchParams?: Promise<{ code?: string }>;
}

export async function generateMetadata({ params }: ReviewPageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "seo.review" });
  return buildPageMetadata({ locale, path: "/danh-gia", title: t("title"), description: t("description") });
}

export default async function ReviewPage({ params, searchParams }: ReviewPageProps) {
  const { locale } = await params;
  const query = await searchParams;
  const t = await getTranslations({ locale, namespace: "review" });
  return (
    <div className="min-h-screen flex flex-col bg-warm-white text-ink">
      <Header />
      <main className="flex-1">
        <PageIntro icon={Star} badge={t("badge")} title={t("pageTitle")} description={t("pageSubtitle")} />
        <Section spacing="compact">
          <Container className="max-w-2xl">
            <ReviewForm initialCode={query?.code} />
          </Container>
        </Section>
      </main>
      <Footer />
    </div>
  );
}
