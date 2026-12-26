"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { RemoteImage } from "@/components/common/RemoteImage";
import { Link } from "@/i18n/navigation";
import { Lookbook } from "@/types/content";

const SEASONS = new Set(["SPRING", "SUMMER", "AUTUMN", "WINTER", "GRADUATION"]);

export interface LookbookCardProps {
  lookbook: Lookbook;
}

export const LookbookCard: React.FC<LookbookCardProps> = ({ lookbook }) => {
  const t = useTranslations("lookbook");
  return (
    <Link
      href={`/lookbook/${lookbook.slug}`}
      className="group relative block aspect-[3/4] rounded-2xl overflow-hidden bg-ivory shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy"
    >
      <RemoteImage
        src={lookbook.coverImageUrl}
        alt={lookbook.title}
        fill
        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
        className="object-cover transition-transform duration-500 group-hover:scale-105"
      />
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/90 to-transparent p-5 pt-16 text-warm-white space-y-1">
        {lookbook.season && SEASONS.has(lookbook.season) && (
          <span className="text-xs uppercase tracking-wider">{t(`season.${lookbook.season}`)}</span>
        )}
        <h2 className="font-serif text-xl">{lookbook.title}</h2>
        <p className="text-xs">{t("photoCount", { count: lookbook.itemCount })}</p>
      </div>
    </Link>
  );
};
