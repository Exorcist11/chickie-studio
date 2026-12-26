import React from "react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { buildPageMetadata } from "@/lib/seo";
import { ContactClientPage } from "./ContactClientPage";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "seo.contact" });
  return buildPageMetadata({
    locale,
    path: "/lien-he",
    title: t("title"),
    description: t("description"),
  });
}

export default function ContactPage() {
  return <ContactClientPage />;
}
