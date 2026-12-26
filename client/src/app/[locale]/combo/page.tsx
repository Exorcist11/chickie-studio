import * as React from "react";
import type { Metadata } from "next";
import { Layers } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { PageIntro } from "@/components/common/PageIntro";
import { ComboCard } from "@/components/features/combos";
import { Container, EmptyState, Footer, Header, Section } from "@/components/ui";
import { getCombos } from "@/lib/api/combo";
import { buildPageMetadata } from "@/lib/seo";

interface ComboPageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: ComboPageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "seo.combo" });
  return buildPageMetadata({ locale, path: "/combo", title: t("title"), description: t("description") });
}

export default async function ComboPage({ params }: ComboPageProps) {
  const { locale } = await params;
  const [t, combos] = await Promise.all([
    getTranslations({ locale, namespace: "combo" }),
    getCombos(),
  ]);

  return (
    <div className="min-h-screen flex flex-col bg-warm-white text-ink">
      <Header />
      <main className="flex-1">
        <PageIntro icon={Layers} badge={t("badge")} title={t("title")} description={t("subtitle")} />
        <Section spacing="compact">
          <Container>
            {combos.length === 0 ? (
              <EmptyState title={t("empty")} description={t("emptyDesc")} />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {combos.map((combo) => (
                  <ComboCard key={combo.id} combo={combo} />
                ))}
              </div>
            )}
          </Container>
        </Section>
      </main>
      <Footer />
    </div>
  );
}
