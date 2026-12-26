"use client";

import { Link } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/Button";

export default function NotFound() {
  const t = useTranslations("notFound");
  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center text-center px-4">
      <span className="font-serif text-6xl md:text-8xl font-bold text-burgundy/20 tracking-wider">
        404
      </span>
      <h1 className="font-serif text-2xl md:text-3xl font-semibold text-ink mt-2 mb-3">
        {t("title")}
      </h1>
      <p className="text-sm md:text-base text-ink-muted max-w-md mb-8 leading-relaxed">
        {t("desc")}
      </p>
      <Link href="/">
        <Button variant="primary" size="md">
          {t("home")}
        </Button>
      </Link>
    </div>
  );
}
