"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import Image from "next/image";
import { ChevronLeft, ChevronRight, Maximize2, X } from "lucide-react";
import { cn } from "@/lib/cn";

export interface GalleryItem {
  id?: string | number;
  src: string;
  alt?: string;
  caption?: string;
}

export interface GalleryProps extends React.HTMLAttributes<HTMLDivElement> {
  items: GalleryItem[];
  aspectRatio?: "3/4" | "4/3" | "16/9" | "1/1";
  showThumbnails?: boolean;
  enableLightbox?: boolean;
}

export const Gallery = React.forwardRef<HTMLDivElement, GalleryProps>(
  (
    {
      items = [],
      aspectRatio = "4/3",
      showThumbnails = true,
      enableLightbox = true,
      className,
      ...props
    },
    ref
  ) => {
    const t = useTranslations("ui.gallery");
    const [activeIndex, setActiveIndex] = React.useState(0);
    const [isLightboxOpen, setIsLightboxOpen] = React.useState(false);

    if (items.length === 0) return null;

    const currentItem = items[activeIndex] || items[0];

    const handlePrev = () => {
      setActiveIndex((prev) => (prev === 0 ? items.length - 1 : prev - 1));
    };

    const handleNext = () => {
      setActiveIndex((prev) => (prev === items.length - 1 ? 0 : prev + 1));
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        handlePrev();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        handleNext();
      } else if (e.key === "Escape" && isLightboxOpen) {
        setIsLightboxOpen(false);
      }
    };

    const aspectClasses = {
      "3/4": "aspect-[3/4]",
      "4/3": "aspect-[4/3]",
      "16/9": "aspect-video",
      "1/1": "aspect-square",
    };

    return (
      <div
        ref={ref}
        role="region"
        aria-label={t("label")}
        onKeyDown={handleKeyDown}
        className={cn("flex flex-col gap-3 focus:outline-none", className)}
        {...props}
      >
        {/* Main Display Frame */}
        <div
          className={cn(
            "relative w-full rounded-2xl overflow-hidden bg-sand/40 border border-line/60 shadow-xs group",
            aspectClasses[aspectRatio]
          )}
        >
          <Image
            src={currentItem.src}
            alt={currentItem.alt || t("photo", { index: activeIndex + 1 })}
            fill
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 70vw, 50vw"
            className="object-cover transition-transform duration-300 group-hover:scale-102"
            priority={activeIndex === 0}
          />

          {/* Badges / Image Counter */}
          <div className="absolute bottom-3 left-3 px-2.5 py-1 rounded-full bg-black/60 backdrop-blur-xs text-white text-xs font-medium select-none">
            {activeIndex + 1} / {items.length}
          </div>

          {/* Fullscreen Zoom Trigger */}
          {enableLightbox && (
            <button
              type="button"
              aria-label={t("zoom")}
              onClick={() => setIsLightboxOpen(true)}
              className="absolute top-3 right-3 w-8 h-8 rounded-full bg-warm-white/80 hover:bg-warm-white text-ink shadow-xs flex items-center justify-center transition-opacity opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
            >
              <Maximize2 className="w-4 h-4" />
            </button>
          )}

          {/* Prev / Next Controls */}
          {items.length > 1 && (
            <>
              <button
                type="button"
                aria-label={t("prev")}
                onClick={handlePrev}
                className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-warm-white/85 hover:bg-warm-white text-ink shadow-sm flex items-center justify-center transition-all opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                aria-label={t("nextPhoto")}
                onClick={handleNext}
                className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-warm-white/85 hover:bg-warm-white text-ink shadow-sm flex items-center justify-center transition-all opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </>
          )}
        </div>

        {/* Thumbnail Strip */}
        {showThumbnails && items.length > 1 && (
          <div className="flex items-center gap-2 overflow-x-auto py-1 scrollbar-none">
            {items.map((item, idx) => {
              const isSelected = idx === activeIndex;
              return (
                <button
                  key={`${item.src}-${idx}`}
                  type="button"
                  aria-label={t("view", { index: idx + 1 })}
                  aria-current={isSelected ? "true" : undefined}
                  onClick={() => setActiveIndex(idx)}
                  className={cn(
                    "relative w-16 h-16 shrink-0 rounded-lg overflow-hidden border-2 transition-all outline-none",
                    isSelected
                      ? "border-burgundy ring-2 ring-burgundy/20 scale-102"
                      : "border-transparent opacity-70 hover:opacity-100"
                  )}
                >
                  <Image
                    src={item.src}
                    alt={t("thumbnail", { alt: item.alt || t("photo", { index: idx + 1 }) })}
                    fill
                    sizes="64px"
                    className="object-cover"
                  />
                </button>
              );
            })}
          </div>
        )}

        {/* Lightbox Modal */}
        {enableLightbox && isLightboxOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={t("zoomDialog")}
            className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4"
          >
            <button
              type="button"
              aria-label={t("closeZoom")}
              onClick={() => setIsLightboxOpen(false)}
              className="absolute top-4 right-4 z-10 w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors"
            >
              <X className="w-6 h-6" />
            </button>

            <div className="relative max-w-4xl max-h-[85vh] w-full h-[80vh] flex items-center justify-center">
              <Image
                src={currentItem.src}
                alt={currentItem.alt || t("zoomed")}
                fill
                sizes="90vw"
                className="object-contain"
              />
            </div>

            {items.length > 1 && (
              <>
                <button
                  type="button"
                  aria-label={t("prev")}
                  onClick={handlePrev}
                  className="absolute left-4 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors"
                >
                  <ChevronLeft className="w-7 h-7" />
                </button>
                <button
                  type="button"
                  aria-label={t("nextPhoto")}
                  onClick={handleNext}
                  className="absolute right-4 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors"
                >
                  <ChevronRight className="w-7 h-7" />
                </button>
              </>
            )}
          </div>
        )}
      </div>
    );
  }
);
Gallery.displayName = "Gallery";
