"use client";

import * as React from "react";
import { CalendarCheck } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

export interface FittingLinkProps {
  productId: number;
}

export const FittingLink: React.FC<FittingLinkProps> = ({ productId }) => {
  const t = useTranslations("fitting");
  return (
    <Link
      href={`/dat-lich-thu-do?product=${productId}`}
      className="flex items-center justify-center gap-2 min-h-[44px] rounded-xl border border-burgundy text-sm font-semibold text-burgundy hover:bg-burgundy/5 transition-colors"
    >
      <CalendarCheck className="w-4 h-4" aria-hidden="true" />
      {t("productCta")}
    </Link>
  );
};
