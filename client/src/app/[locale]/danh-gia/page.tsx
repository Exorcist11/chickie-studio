import * as React from "react";
import type { Metadata } from "next";
import { Star } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { PageIntro } from "@/components/common/PageIntro";
import { ReviewForm } from "@/components/features/content";
import { Container, Footer, Header, Section } from "@/components/ui";
import { buildPageMetadata } from "@/lib/seo";

interface ReviewPageProps {
  params: { locale: string };
  searchParams?: { code?: string };
}

export async function generateMetadata({ params: { locale } }: ReviewPageProps): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: "seo.review" });
  return buildPageMetadata({ locale, path: "/danh-gia", title: t("title"), description: t("description") });
}

export default async function ReviewPage({ params: { locale }, searchParams }: ReviewPageProps) {
  const t = await getTranslations({ locale, namespace: "review" });
  return (
    <div className="min-h-screen flex flex-col bg-warm-white text-ink">
      <Header />
      <main className="flex-1">
        <PageIntro icon={Star} badge={t("badge")} title={t("pageTitle")} description={t("pageSubtitle")} />
        <Section spacing="compact">
          <Container className="max-w-2xl">
            <ReviewForm initialCode={searchParams?.code} />
          </Container>
        </Section>
      </main>
      <Footer />
    </div>
  );
}
