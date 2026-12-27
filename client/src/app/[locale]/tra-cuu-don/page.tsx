import React, { Suspense } from "react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { buildPageMetadata } from "@/lib/seo";
import { TrackingClientPage } from "./TrackingClientPage";
import { TrackingSkeleton } from "@/components/features/tracking";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "seo.tracking" });
  return buildPageMetadata({
    locale,
    path: "/tra-cuu-don",
    title: t("title"),
    description: t("description"),
  });
}

export default function TrackingPage() {
  return (
    <Suspense fallback={<TrackingSkeleton className="max-w-5xl mx-auto p-8" />}>
      <TrackingClientPage />
    </Suspense>
  );
}
