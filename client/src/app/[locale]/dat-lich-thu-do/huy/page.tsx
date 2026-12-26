import * as React from "react";
import type { Metadata } from "next";
import { CalendarX } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { PageIntro } from "@/components/common/PageIntro";
import { FittingCancelForm } from "@/components/features/fitting";
import { Container, Footer, Header, Section } from "@/components/ui";

interface CancelFittingPageProps {
  params: { locale: string };
  searchParams?: { code?: string };
}

export async function generateMetadata({ params: { locale } }: CancelFittingPageProps): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: "seo.cancelFitting" });
  return { title: t("title"), robots: { index: false } };
}

export default async function CancelFittingPage({ params: { locale }, searchParams }: CancelFittingPageProps) {
  const t = await getTranslations({ locale, namespace: "fitting" });
  return (
    <div className="min-h-screen flex flex-col bg-warm-white text-ink">
      <Header />
      <main className="flex-1">
        <PageIntro icon={CalendarX} badge={t("badge")} title={t("cancelTitle")} description={t("cancelSubtitle")} />
        <Section spacing="compact">
          <Container className="max-w-xl">
            <FittingCancelForm initialCode={searchParams?.code} />
          </Container>
        </Section>
      </main>
      <Footer />
    </div>
  );
}
