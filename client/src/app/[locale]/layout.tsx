import React, { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { I18nProvider } from "@/components/providers/I18nProvider";
import { ShopSettingsProvider } from "@/components/providers/ShopSettingsProvider";
import { NavigationProgressBar } from "@/components/common";
import { Toaster } from "@/components/ui/Notify";
import { fontLora, fontBeVietnamPro } from "@/lib/fonts";
import { getShopSettings } from "@/lib/api/settings";
import { SITE_URL } from "@/lib/seo";
import { locales, Locale } from "@/i18n/navigation";
import "@/styles/main.scss";

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const isEn = locale === "en";
  return {
    metadataBase: new URL(SITE_URL),
    title: isEn
      ? "Chickie Studio | Designer Dress & Photoshoot Combo Rentals"
      : "Chickie Studio | Dịch Vụ Cho Thuê Váy & Combo Chụp Ảnh",
    description: isEn
      ? "Chickie Studio - Premium designer dress rentals, traditional Ao Dai, and professional camera combos in Hanoi."
      : "Chickie Studio - Cho thuê váy thiết kế cao cấp, áo dài truyền thống & combo máy ảnh chuyên nghiệp.",
  };
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!locales.includes(locale as Locale)) {
    notFound();
  }

  setRequestLocale(locale);
  const settings = await getShopSettings();

  return (
    <html
      lang={locale}
      className={`${fontLora.variable} ${fontBeVietnamPro.variable} antialiased`}
    >
      <body className="min-h-screen bg-warm-white text-ink font-sans selection:bg-burgundy selection:text-white">
        <I18nProvider locale={locale}>
          <ShopSettingsProvider settings={settings}>
            <Suspense fallback={null}>
              <NavigationProgressBar />
            </Suspense>
            {children}
            <Toaster />
          </ShopSettingsProvider>
        </I18nProvider>
      </body>
    </html>
  );
}
