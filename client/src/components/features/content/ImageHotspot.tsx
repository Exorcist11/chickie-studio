"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { RemoteImage } from "@/components/common/RemoteImage";
import { Link } from "@/i18n/navigation";
import { formatVnd } from "@/lib/format";
import { LookbookHotspot, LookbookItem } from "@/types/content";

export interface ImageHotspotProps {
  item: LookbookItem;
}

const PIN_RADIUS = 7;
/** Vùng chạm 44px theo chuẩn trợ năng cho màn hình cảm ứng */
const TOUCH_RADIUS = 22;

/** Ảnh lookbook có điểm ghim sản phẩm; ghim vẽ bằng SVG nên đúng tọa độ phần trăm ở mọi kích thước (CNT-005). */
export const ImageHotspot: React.FC<ImageHotspotProps> = ({ item }) => {
  const t = useTranslations("lookbook");
  const [active, setActive] = React.useState<LookbookHotspot | null>(null);

  const toggle = (hotspot: LookbookHotspot) =>
    setActive((current) => (current === hotspot ? null : hotspot));

  React.useEffect(() => {
    if (!active) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setActive(null);
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [active]);

  return (
    <figure className="relative break-inside-avoid mb-5 rounded-2xl overflow-hidden bg-ivory shadow-card">
      <div className="relative">
        <RemoteImage
          src={item.imageUrl}
          alt={item.caption || t("photoAlt")}
          width={900}
          height={1200}
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          className="w-full h-auto"
        />
        <svg className="absolute inset-0 w-full h-full">
          {item.hotspots.map((hotspot) => (
            <g
              key={`${hotspot.productId}-${hotspot.x}-${hotspot.y}`}
              role="button"
              tabIndex={0}
              aria-label={t("viewProduct", { name: hotspot.productName })}
              aria-expanded={active === hotspot}
              onClick={() => toggle(hotspot)}
              onKeyDown={(event) => {
                if (event.key !== "Enter" && event.key !== " ") return;
                event.preventDefault();
                toggle(hotspot);
              }}
              className="group cursor-pointer outline-none"
            >
              <circle cx={`${hotspot.x}%`} cy={`${hotspot.y}%`} r={TOUCH_RADIUS} className="fill-transparent group-focus-visible:stroke-white group-focus-visible:stroke-2" />
              <circle cx={`${hotspot.x}%`} cy={`${hotspot.y}%`} r={PIN_RADIUS * 2} className="fill-white/40 motion-safe:animate-pulse" />
              <circle cx={`${hotspot.x}%`} cy={`${hotspot.y}%`} r={PIN_RADIUS} className="fill-burgundy stroke-white stroke-2" />
            </g>
          ))}
        </svg>
      </div>
      {active && (
        <div className="absolute inset-x-3 bottom-3 flex items-center gap-3 rounded-xl bg-white p-3 shadow-raised">
          <RemoteImage
            src={active.thumbnailUrl}
            alt=""
            width={56}
            height={56}
            className="w-14 h-14 rounded-lg object-cover shrink-0"
          />
          <div className="min-w-0 flex-1 text-sm">
            <p className="font-medium text-ink line-clamp-2">{active.productName}</p>
            <p className="text-burgundy font-semibold">
              {t("pricePerDay", { price: formatVnd(active.rentalPrice) })}
            </p>
          </div>
          <Link
            href={`/products/${active.productSlug}`}
            className="shrink-0 px-3 py-2 rounded-btn bg-burgundy text-warm-white text-xs font-semibold hover:bg-burgundy/90"
          >
            {t("rent")}
          </Link>
        </div>
      )}
      {item.caption && !active && (
        <figcaption className="px-4 py-3 text-sm text-ink-muted bg-white">{item.caption}</figcaption>
      )}
    </figure>
  );
};
