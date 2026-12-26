import React, { useState } from "react";
import { X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Hotspot } from "../../../types/content";
import { ProductPicker } from "../ProductPicker";

const MAX_HOTSPOTS = 10;
const PIN_RADIUS = 11;

export interface HotspotEditorProps {
  imageUrl: string;
  value: Hotspot[];
  onChange: (hotspots: Hotspot[]) => void;
}

const roundPercent = (value: number) => Math.round(Math.min(100, Math.max(0, value)) * 10) / 10;

/** Bấm lên ảnh để đặt điểm ghim rồi chọn sản phẩm; tọa độ lưu theo phần trăm nên đúng ở mọi kích thước. */
export const HotspotEditor: React.FC<HotspotEditorProps> = ({ imageUrl, value, onChange }) => {
  const { t } = useTranslation();
  const [draft, setDraft] = useState<{ x: number; y: number }>();

  const handlePlace = (event: React.MouseEvent<SVGSVGElement>) => {
    if (value.length >= MAX_HOTSPOTS) return;
    const rect = event.currentTarget.getBoundingClientRect();
    setDraft({
      x: roundPercent(((event.clientX - rect.left) / (rect.width || 1)) * 100),
      y: roundPercent(((event.clientY - rect.top) / (rect.height || 1)) * 100),
    });
  };

  return (
    <div className="space-y-3">
      <p className="text-xs text-ink-muted">{t("hotspot.hint", { max: MAX_HOTSPOTS })}</p>
      <div className="relative inline-block max-w-full">
        <img src={imageUrl} alt={t("hotspot.image")} className="max-h-96 max-w-full rounded-lg" />
        <svg
          data-testid="hotspot-canvas"
          className="absolute inset-0 h-full w-full cursor-crosshair"
          onClick={handlePlace}
          role="img"
          aria-label={t("hotspot.image")}
        >
          {value.map((hotspot, index) => (
            <g key={`${hotspot.x}-${hotspot.y}-${hotspot.productId}`} className="text-burgundy">
              <circle cx={`${hotspot.x}%`} cy={`${hotspot.y}%`} r={PIN_RADIUS} fill="currentColor" />
              <text x={`${hotspot.x}%`} y={`${hotspot.y}%`} dy="4" textAnchor="middle" className="fill-white text-xs font-semibold">
                {index + 1}
              </text>
            </g>
          ))}
          {draft && (
            <circle cx={`${draft.x}%`} cy={`${draft.y}%`} r={PIN_RADIUS} className="fill-white stroke-burgundy stroke-2" />
          )}
        </svg>
      </div>
      {draft && (
        <ProductPicker
          label={t("hotspot.pickProduct")}
          value={[]}
          maxCount={1}
          onChange={([product]) => {
            onChange([...value, { ...draft, productId: product.id, productName: product.name }]);
            setDraft(undefined);
          }}
        />
      )}
      <ol className="space-y-1 text-sm">
        {value.map((hotspot, index) => (
          <li key={`${hotspot.x}-${hotspot.y}-${hotspot.productId}`} className="flex items-center gap-2">
            <span className="font-semibold">{index + 1}.</span> {hotspot.productName}
            <button
              type="button"
              aria-label={t("hotspot.remove", { index: index + 1 })}
              onClick={() => onChange(value.filter((_, itemIndex) => itemIndex !== index))}
            >
              <X className="h-4 w-4 text-danger" />
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
};
