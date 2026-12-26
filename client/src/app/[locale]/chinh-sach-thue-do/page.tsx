import React from "react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { buildPageMetadata } from "@/lib/seo";
import { PolicyClientPage } from "./PolicyClientPage";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "seo.policy" });
  return buildPageMetadata({
    locale,
    path: "/chinh-sach-thue-do",
    title: t("title"),
    description: t("description"),
  });
}

export default function PolicyPage() {
  return <PolicyClientPage />;
}
