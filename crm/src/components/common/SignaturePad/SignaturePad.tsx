import React, { useRef } from "react";
import { Eraser } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "../../ui/Button";

const CANVAS_WIDTH = 560;
const CANVAS_HEIGHT = 180;
const STROKE_WIDTH = 2.5;

export interface SignaturePadProps {
  label: string;
  /** PNG dạng data URL, hoặc undefined khi đã xóa. */
  onChange: (dataUrl: string | undefined) => void;
}

/** Khung ký tên cho khách trên máy tính bảng hoặc chuột. */
export const SignaturePad: React.FC<SignaturePadProps> = ({ label, onChange }) => {
  const { t } = useTranslation();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isDrawing = useRef(false);

  const getPoint = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / (rect.width || CANVAS_WIDTH)) * CANVAS_WIDTH,
      y: ((event.clientY - rect.top) / (rect.height || CANVAS_HEIGHT)) * CANVAS_HEIGHT,
    };
  };

  const handleStart = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const context = event.currentTarget.getContext("2d");
    if (!context) return;
    const { x, y } = getPoint(event);
    isDrawing.current = true;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    context.lineWidth = STROKE_WIDTH;
    context.lineCap = "round";
    context.beginPath();
    context.moveTo(x, y);
  };

  const handleMove = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const context = event.currentTarget.getContext("2d");
    if (!isDrawing.current || !context) return;
    const { x, y } = getPoint(event);
    context.lineTo(x, y);
    context.stroke();
  };

  const handleEnd = () => {
    if (!isDrawing.current) return;
    isDrawing.current = false;
    onChange(canvasRef.current?.toDataURL("image/png"));
  };

  const handleClear = () => {
    canvasRef.current?.getContext("2d")?.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    onChange(undefined);
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-ink">{label}</p>
        <Button type="button" variant="ghost" size="sm" onClick={handleClear} leftIcon={<Eraser className="h-4 w-4" />}>
          {t("signature.clear")}
        </Button>
      </div>
      <canvas
        ref={canvasRef}
        width={CANVAS_WIDTH}
        height={CANVAS_HEIGHT}
        role="img"
        aria-label={label}
        onPointerDown={handleStart}
        onPointerMove={handleMove}
        onPointerUp={handleEnd}
        onPointerCancel={handleEnd}
        className="w-full touch-none rounded-lg border border-dashed border-line bg-white"
      />
    </div>
  );
};
