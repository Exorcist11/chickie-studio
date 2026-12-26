"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { RemoteImage } from "@/components/common/RemoteImage";
import { Link } from "@/i18n/navigation";
import { formatVnd } from "@/lib/format";
import { Combo } from "@/types/combo";

export interface ComboCardProps {
  combo: Combo;
}

export const ComboCard: React.FC<ComboCardProps> = ({ combo }) => {
  const t = useTranslations("combo");
  return (
    <Link
      href={`/combo/${combo.slug}`}
      className="group flex flex-col rounded-2xl overflow-hidden bg-white border border-line shadow-card hover:shadow-raised hover:-translate-y-1 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy"
    >
      <div className="relative aspect-[4/3] bg-ivory">
        <RemoteImage
          src={combo.imageUrl || combo.products[0]?.thumbnailUrl}
          alt={combo.name}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          className="object-cover"
        />
        {combo.savings > 0 && (
          <span className="absolute top-3 left-3 px-3 py-1 rounded-full bg-burgundy text-warm-white text-xs font-semibold">
            {t("save", { amount: formatVnd(combo.savings) })}
          </span>
        )}
      </div>
      <div className="p-5 flex flex-col flex-1 gap-2">
        <h2 className="font-serif text-lg font-medium text-ink group-hover:text-burgundy transition-colors">
          {combo.name}
        </h2>
        <p className="text-xs text-ink-muted line-clamp-2">
          {combo.products.map(({ name }) => name).join(" + ")}
        </p>
        <p className="mt-auto pt-2 flex items-baseline gap-2">
          <span className="text-lg font-bold text-burgundy">{formatVnd(combo.rentalPrice)}</span>
          <span className="text-xs text-ink-muted">{t("perDay")}</span>
          {combo.savings > 0 && (
            <s className="text-xs text-ink-muted ml-auto">{formatVnd(combo.originalPrice)}</s>
          )}
        </p>
      </div>
    </Link>
  );
};
