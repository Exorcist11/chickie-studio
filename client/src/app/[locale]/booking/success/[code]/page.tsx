import React, { Suspense } from "react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { BookingSuccessClientPage } from "./BookingSuccessClientPage";

interface BookingSuccessPageProps {
  params: Promise<{ locale: string; code: string }>;
}

export async function generateMetadata({
  params,
}: BookingSuccessPageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "seo" });
  // Trang chứa thông tin cá nhân của khách nên không cho công cụ tìm kiếm lập chỉ mục
  return { title: t("receipt.title"), robots: { index: false, follow: false } };
}

export default function BookingSuccessPage() {
  return (
    <Suspense fallback={null}>
      <BookingSuccessClientPage />
    </Suspense>
  );
}
