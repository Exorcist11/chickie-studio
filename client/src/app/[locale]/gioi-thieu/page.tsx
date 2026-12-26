import React from "react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { buildPageMetadata } from "@/lib/seo";
import { AboutClientPage } from "./AboutClientPage";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "seo.about" });
  return buildPageMetadata({
    locale,
    path: "/gioi-thieu",
    title: t("title"),
    description: t("description"),
  });
}

export default function AboutPage() {
  return <AboutClientPage />;
}
