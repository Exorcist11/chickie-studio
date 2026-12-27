"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import {
  Camera,
  Filter,
  RotateCcw,
  Search,
  Shirt,
  SlidersHorizontal,
  Sparkles,
  X,
  CheckCircle2,
} from "lucide-react";
import { ProductCard } from "@/components/ui/ProductCard";
import { Select } from "@/components/ui/Select";
import { EmptyState } from "@/components/ui/EmptyState";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import { ProductListItem } from "@/types/product";
import { Category } from "@/types/category";
import { formatImageUrl } from "@/lib/api/product";
import { BusinessPillar, resolveProductPillar } from "../product-pillar.config";

export type SortOption =
  | "default"
  | "price-asc"
  | "price-desc"
  | "name-asc"
  | "name-desc";

const PILLAR_BY_TYPE: Record<string, BusinessPillar> = {
  costume: "COSTUME",
  camera: "CAMERA",
  photography: "PHOTOGRAPHY",
};

const getPillar = (product: ProductListItem): BusinessPillar =>
  resolveProductPillar(product.type, product.categoryName);

const uniqueValues = (values: string[]): string[] =>
  Array.from(new Set(values.filter(Boolean)));

export interface ProductCatalogViewProps {
  products: ProductListItem[];
  categories: Category[];
  initialCategorySlug?: string;
  initialType?: string;
  initialSearch?: string;
  className?: string;
}

export const ProductCatalogView: React.FC<ProductCatalogViewProps> = ({
  products = [],
  categories = [],
  initialCategorySlug = "",
  initialType = "",
  initialSearch = "",
  className,
}) => {
  const t = useTranslations("catalog");
  const tPillar = useTranslations("pillar");
  // Resolve initial business type (Pillar)
  const resolvedInitialType = React.useMemo(() => {
    if (initialType) {
      return initialType.toLowerCase();
    }
    if (initialCategorySlug === "may-anh-du-lich") {
      return "camera";
    }
    if (
      initialCategorySlug === "chup-anh-ngoai-canh" ||
      initialCategorySlug === "chup-anh-studio"
    ) {
      return "photography";
    }
    return "";
  }, [initialType, initialCategorySlug]);

  // Filter states
  const [selectedType, setSelectedType] = React.useState<string>(resolvedInitialType);
  const [selectedCategorySlug, setSelectedCategorySlug] =
    React.useState<string>(initialCategorySlug);
  const [searchKeyword, setSearchKeyword] = React.useState<string>(initialSearch);
  const [selectedSize, setSelectedSize] = React.useState<string>("");
  const [selectedColor, setSelectedColor] = React.useState<string>("");
  const [priceRange, setPriceRange] = React.useState<string>("all");
  const [sortBy, setSortBy] = React.useState<SortOption>("default");

  // Mobile drawer filter toggle
  const [isMobileFilterOpen, setIsMobileFilterOpen] = React.useState<boolean>(false);

  // Sync state if props change (e.g. Header navigation)
  React.useEffect(() => {
    setSelectedType(resolvedInitialType || "");
  }, [resolvedInitialType]);

  React.useEffect(() => {
    setSelectedCategorySlug(initialCategorySlug || "");
  }, [initialCategorySlug]);

  React.useEffect(() => {
    setSearchKeyword(initialSearch || "");
  }, [initialSearch]);

  // Clear all filters
  const handleClearFilters = () => {
    setSelectedCategorySlug("");
    setSearchKeyword("");
    setSelectedSize("");
    setSelectedColor("");
    setPriceRange("all");
    setSortBy("default");
  };

  const hasActiveFilters =
    Boolean(selectedCategorySlug) ||
    Boolean(searchKeyword) ||
    Boolean(selectedSize) ||
    Boolean(selectedColor) ||
    priceRange !== "all" ||
    sortBy !== "default";

  // Categories belonging to currently selected pillar
  const visibleCategories = React.useMemo(() => {
    if (!selectedType) {
      return categories;
    }
    if (selectedType === "camera") {
      return categories.filter(
        (c) => c.type?.toUpperCase() === "CAMERA" || c.slug === "may-anh-du-lich"
      );
    }
    if (selectedType === "photography") {
      return categories.filter(
        (c) =>
          c.type?.toUpperCase() === "PHOTOGRAPHY" ||
          c.slug === "chup-anh-ngoai-canh" ||
          c.slug === "chup-anh-studio"
      );
    }
    if (selectedType === "costume") {
      return categories.filter(
        (c) =>
          c.type?.toUpperCase() === "COSTUME" ||
          (!c.type &&
            c.slug !== "may-anh-du-lich" &&
            c.slug !== "chup-anh-ngoai-canh" &&
            c.slug !== "chup-anh-studio")
      );
    }
    return categories;
  }, [categories, selectedType]);

  // Size và màu chỉ có ý nghĩa với trang phục, lấy từ biến thể thật của sản phẩm
  const showVariantFilters =
    selectedType !== "camera" && selectedType !== "photography";
  const { sizeOptions, colorOptions } = React.useMemo(() => {
    const variants = products
      .filter((p) => getPillar(p) === "COSTUME")
      .flatMap((p) => p.variants ?? []);
    return {
      sizeOptions: uniqueValues(variants.map((variant) => variant.size)),
      colorOptions: uniqueValues(variants.map((variant) => variant.color)),
    };
  }, [products]);

  // Filter & Sort logic
  const filteredAndSortedProducts = React.useMemo(() => {
    let result = [...products];

    // 0. Filter by Business Pillar (type)
    const pillar = PILLAR_BY_TYPE[selectedType];
    if (pillar) {
      result = result.filter((p) => getPillar(p) === pillar);
    }

    // 1. Filter by Category
    if (selectedCategorySlug) {
      const cat = categories.find((c) => c.slug === selectedCategorySlug);
      if (cat) {
        result = result.filter(
          (p) =>
            p.categoryId === cat.id ||
            p.categoryName?.toLowerCase() === cat.name.toLowerCase()
        );
      }
    }

    // 2. Filter by Search Keyword
    if (searchKeyword.trim()) {
      const q = searchKeyword.toLowerCase().trim();
      result = result.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.productCode?.toLowerCase().includes(q) ||
          (p.categoryName && p.categoryName.toLowerCase().includes(q))
      );
    }

    // 3. Filter by Price Range
    if (priceRange === "under-200") {
      result = result.filter((p) => p.rentalPrice < 200000);
    } else if (priceRange === "200-300") {
      result = result.filter(
        (p) => p.rentalPrice >= 200000 && p.rentalPrice <= 300000
      );
    } else if (priceRange === "above-300") {
      result = result.filter((p) => p.rentalPrice > 300000);
    }

    // 4. Lọc size và màu trên cùng một biến thể để không ra món thiếu tổ hợp đã chọn
    if (showVariantFilters && (selectedSize || selectedColor)) {
      result = result.filter((p) =>
        p.variants?.some(
          (variant) =>
            (!selectedSize || variant.size === selectedSize) &&
            (!selectedColor || variant.color === selectedColor)
        )
      );
    }

    // 5. Sort Products
    if (sortBy === "price-asc") {
      result.sort((a, b) => a.rentalPrice - b.rentalPrice);
    } else if (sortBy === "price-desc") {
      result.sort((a, b) => b.rentalPrice - a.rentalPrice);
    } else if (sortBy === "name-asc") {
      result.sort((a, b) => a.name.localeCompare(b.name, "vi"));
    } else if (sortBy === "name-desc") {
      result.sort((a, b) => b.name.localeCompare(a.name, "vi"));
    }

    return result;
  }, [
    products,
    categories,
    selectedType,
    selectedCategorySlug,
    searchKeyword,
    priceRange,
    showVariantFilters,
    selectedSize,
    selectedColor,
    sortBy,
  ]);

  // Sidebar Filter Content (Shared between Desktop & Mobile)
  const FilterContent = (
    <div className="space-y-6 text-left">
      {/* Categories Filter */}
      <div className="space-y-3 pb-5 border-b border-line">
        <h3 className="text-xs font-semibold text-ink uppercase tracking-wider">
          {t("category")}
        </h3>
        <div className="flex flex-col gap-2">
          <label className="flex items-center gap-2.5 text-xs text-ink cursor-pointer hover:text-burgundy transition-colors">
            <input
              type="radio"
              name="catalog-category"
              checked={!selectedCategorySlug}
              onChange={() => setSelectedCategorySlug("")}
              className="accent-burgundy w-3.5 h-3.5 cursor-pointer"
            />
            <span className={!selectedCategorySlug ? "font-semibold text-burgundy" : ""}>
              {t("allCategories", { count: visibleCategories.length })}
            </span>
          </label>

          {visibleCategories.map((cat) => {
            const isChecked = selectedCategorySlug === cat.slug;
            return (
              <label
                key={cat.id}
                className="flex items-center gap-2.5 text-xs text-ink cursor-pointer hover:text-burgundy transition-colors"
              >
                <input
                  type="radio"
                  name="catalog-category"
                  checked={isChecked}
                  onChange={() => setSelectedCategorySlug(cat.slug)}
                  className="accent-burgundy w-3.5 h-3.5 cursor-pointer"
                />
                <span className={isChecked ? "font-semibold text-burgundy" : ""}>
                  {cat.name}
                </span>
              </label>
            );
          })}
        </div>
      </div>

      {/* Conditional: Size Filter for Costumes */}
      {showVariantFilters && sizeOptions.length > 0 && (
        <div className="space-y-3 pb-5 border-b border-line">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold text-ink uppercase tracking-wider">
              {t("size")}
            </h3>
            {selectedSize && (
              <button
                type="button"
                onClick={() => setSelectedSize("")}
                className="text-[11px] text-ink-muted hover:text-burgundy underline"
              >
                {t("clear")}
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {sizeOptions.map((size) => {
              const isSelected = selectedSize === size;
              return (
                <button
                  key={size}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setSelectedSize(isSelected ? "" : size)}
                  className={cn(
                    "min-w-9 h-9 px-2 rounded-btn text-xs font-medium transition-all select-none border",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy",
                    isSelected
                      ? "bg-burgundy text-warm-white border-burgundy shadow-xs font-semibold"
                      : "bg-white text-ink border-line hover:border-burgundy/50 hover:bg-ivory"
                  )}
                >
                  {size}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Conditional: Color Filter for Costumes */}
      {showVariantFilters && colorOptions.length > 0 && (
        <div className="space-y-3 pb-5 border-b border-line">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold text-ink uppercase tracking-wider">
              {t("color")}
            </h3>
            {selectedColor && (
              <button
                type="button"
                onClick={() => setSelectedColor("")}
                className="text-[11px] text-ink-muted hover:text-burgundy underline"
              >
                {t("clear")}
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 gap-2">
            {colorOptions.map((color) => {
              const isSelected = selectedColor === color;
              return (
                <button
                  key={color}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setSelectedColor(isSelected ? "" : color)}
                  className={cn(
                    "px-2.5 py-1.5 rounded-lg border text-xs text-left transition-all",
                    isSelected
                      ? "border-burgundy bg-burgundy/10 text-burgundy font-medium"
                      : "border-line bg-white text-ink hover:border-burgundy/40"
                  )}
                >
                  <span className="block truncate">{color}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Special Highlights for Camera Rental */}
      {selectedType === "camera" && (
        <div className="p-3.5 rounded-xl bg-ivory/60 border border-line/80 space-y-2.5 text-xs text-ink-muted">
          <div className="flex items-center gap-2 font-semibold text-ink">
            <Camera className="w-4 h-4 text-burgundy" />
            <span>{t("cameraPerks")}</span>
          </div>
          <ul className="space-y-1.5 text-[11px] leading-relaxed">
            <li className="flex items-start gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-burgundy shrink-0 mt-0.5" />
              <span>{t("cameraPerk1")}</span>
            </li>
            <li className="flex items-start gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-burgundy shrink-0 mt-0.5" />
              <span>{t("cameraPerk2")}</span>
            </li>
            <li className="flex items-start gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-burgundy shrink-0 mt-0.5" />
              <span>{t("cameraPerk3")}</span>
            </li>
          </ul>
        </div>
      )}

      {/* Special Highlights for Photography Packages */}
      {selectedType === "photography" && (
        <div className="p-3.5 rounded-xl bg-ivory/60 border border-line/80 space-y-2.5 text-xs text-ink-muted">
          <div className="flex items-center gap-2 font-semibold text-ink">
            <Sparkles className="w-4 h-4 text-burgundy" />
            <span>{t("photoPerks")}</span>
          </div>
          <ul className="space-y-1.5 text-[11px] leading-relaxed">
            <li className="flex items-start gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-burgundy shrink-0 mt-0.5" />
              <span>{t("photoPerk1")}</span>
            </li>
            <li className="flex items-start gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-burgundy shrink-0 mt-0.5" />
              <span>{t("photoPerk2")}</span>
            </li>
            <li className="flex items-start gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-burgundy shrink-0 mt-0.5" />
              <span>{t("photoPerk3")}</span>
            </li>
          </ul>
        </div>
      )}

      {/* Price Range Filter */}
      <div className="space-y-3 pb-5 border-b border-line">
        <h3 className="text-xs font-semibold text-ink uppercase tracking-wider">
          {t("priceRange")}
        </h3>
        <div className="flex flex-col gap-2">
          {[
            { value: "all", label: t("priceAll") },
            { value: "under-200", label: t("priceUnder") },
            { value: "200-300", label: "200.000đ - 300.000đ" },
            { value: "above-300", label: t("priceAbove") },
          ].map((item) => (
            <label
              key={item.value}
              className="flex items-center gap-2.5 text-xs text-ink cursor-pointer hover:text-burgundy transition-colors"
            >
              <input
                type="radio"
                name="catalog-price-range"
                value={item.value}
                checked={priceRange === item.value}
                onChange={(e) => setPriceRange(e.target.value)}
                className="accent-burgundy w-3.5 h-3.5 cursor-pointer"
              />
              <span className={priceRange === item.value ? "font-semibold text-burgundy" : ""}>
                {item.label}
              </span>
            </label>
          ))}
        </div>
      </div>

      {/* Reset Filters button */}
      {hasActiveFilters && (
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={handleClearFilters}
          className="w-full justify-center text-xs"
        >
          <RotateCcw className="w-3.5 h-3.5 mr-1.5" />
          {t("clearAll")}
        </Button>
      )}
    </div>
  );

  return (
    <div className={cn("space-y-6", className)}>
      {/* Top Toolbar: Search + Count + Sort Dropdown */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 p-4 rounded-2xl bg-white border border-line shadow-xs">
        {/* Left: Search input & Mobile filter toggle */}
        <div className="flex items-center gap-2 flex-1 max-w-md">
          {/* Mobile Filter Button */}
          <button
            type="button"
            onClick={() => setIsMobileFilterOpen(true)}
            aria-label={t("openFilters")}
            className="lg:hidden flex items-center justify-center gap-1.5 px-3 py-2 rounded-btn bg-ivory text-ink text-xs font-medium border border-line shrink-0"
          >
            <Filter className="w-3.5 h-3.5 text-burgundy" />
            <span>{t("filters")}</span>
          </button>

          {/* Search Box */}
          <div className="relative w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-muted pointer-events-none" />
            <input
              type="text"
              value={searchKeyword}
              onChange={(e) => setSearchKeyword(e.target.value)}
              placeholder={t("searchPlaceholder")}
              className="w-full pl-9 pr-3.5 py-2 text-xs rounded-btn bg-warm-white border border-line text-ink focus:outline-none focus:border-burgundy focus:ring-2 focus:ring-burgundy/20"
            />
            {searchKeyword && (
              <button
                type="button"
                onClick={() => setSearchKeyword("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink p-1"
                aria-label={t("clearSearch")}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Right: Count & Sort Price Dropdown */}
        <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
          <span className="text-xs text-ink-muted whitespace-nowrap">
            {t("showing", { count: filteredAndSortedProducts.length })}
          </span>

          {/* Sort Dropdown Component */}
          <div className="w-48 sm:w-56">
            <label htmlFor="product-sort-select" className="sr-only">
              {t("sort")}
            </label>
            <Select
              id="product-sort-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              options={[
                { label: t("sortNewest"), value: "default" },
                { label: t("sortPriceAsc"), value: "price-asc" },
                { label: t("sortPriceDesc"), value: "price-desc" },
                { label: t("sortNameAsc"), value: "name-asc" },
                { label: t("sortNameDesc"), value: "name-desc" },
              ]}
              className="py-1.5 text-xs min-h-[38px] bg-warm-white"
            />
          </div>
        </div>
      </div>

      {/* 4. Main Catalog Layout (2 Columns: Sidebar + Products Grid) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Desktop Left Sidebar (3/12 cols) */}
        <aside className="hidden lg:block lg:col-span-3 sticky top-24 rounded-2xl bg-white border border-line p-5 shadow-xs space-y-6">
          <div className="flex items-center justify-between pb-3 border-b border-line">
            <div className="flex items-center gap-2 text-sm font-semibold text-ink">
              <SlidersHorizontal className="w-4 h-4 text-burgundy" />
              <span>{t("searchFilters")}</span>
            </div>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleClearFilters}
                className="text-xs text-burgundy hover:underline font-medium"
              >
                {t("reset")}
              </button>
            )}
          </div>

          {FilterContent}
        </aside>

        {/* Right Products Grid (9/12 cols) */}
        <div className="lg:col-span-9 space-y-6">
          {filteredAndSortedProducts.length === 0 ? (
            <EmptyState
              icon={
                selectedType === "camera" ? (
                  <Camera className="w-7 h-7 stroke-[1.5]" />
                ) : selectedType === "photography" ? (
                  <Sparkles className="w-7 h-7 stroke-[1.5]" />
                ) : (
                  <Shirt className="w-7 h-7 stroke-[1.5]" />
                )
              }
              title={
                selectedType === "camera"
                  ? t("emptyCameraTitle")
                  : selectedType === "photography"
                  ? t("emptyPhotoTitle")
                  : t("emptyTitle")
              }
              description={
                selectedType === "camera"
                  ? t("emptyCameraDesc")
                  : selectedType === "photography"
                  ? t("emptyPhotoDesc")
                  : t("emptyDesc")
              }
              action={
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={handleClearFilters}
                >
                  <RotateCcw className="w-3.5 h-3.5 mr-1.5" />
                  {t("clearAll")}
                </Button>
              }
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredAndSortedProducts.map((p) => {
                const pillar = getPillar(p);
                return (
                  <ProductCard
                    key={p.id}
                    id={p.id}
                    name={p.name}
                    slug={p.slug}
                    pillar={pillar}
                    badge={t(`badge.${pillar}`)}
                    perDayLabel={tPillar(`${pillar}.priceUnit`)}
                    imageUrl={formatImageUrl(p.thumbnailUrl)}
                    price={p.rentalPrice}
                  />
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Mobile Drawer Filter */}
      {isMobileFilterOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="mobile-filter-title"
          className="fixed inset-0 z-50 flex justify-end bg-ink/50 backdrop-blur-xs lg:hidden animate-in fade-in"
          onClick={() => setIsMobileFilterOpen(false)}
        >
          <div
            className="w-full max-w-xs h-full bg-warm-white p-6 shadow-2xl flex flex-col justify-between overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-6">
              <div className="flex items-center justify-between pb-3 border-b border-line">
                <h2 id="mobile-filter-title" className="text-base font-semibold text-ink">
                  {t("productFilters")}
                </h2>
                <button
                  type="button"
                  onClick={() => setIsMobileFilterOpen(false)}
                  aria-label={t("closeFilters")}
                  className="p-1 rounded-full text-ink-muted hover:text-ink hover:bg-ivory"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {FilterContent}
            </div>

            <div className="pt-4 border-t border-line mt-6">
              <Button
                variant="primary"
                size="md"
                onClick={() => setIsMobileFilterOpen(false)}
                className="w-full justify-center"
              >
                {t("apply", { count: filteredAndSortedProducts.length })}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
