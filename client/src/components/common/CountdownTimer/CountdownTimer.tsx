"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { Clock, AlertTriangle, AlertCircle } from "lucide-react";
import { cn } from "@/lib/cn";

export interface CountdownTimerProps {
  /** Thời điểm hết hạn giữ chỗ (ISO 8601 string, timestamp ms hoặc Date object) */
  expiresAt: string | number | Date | null | undefined;
  /** Callback được gọi một lần khi bộ đếm chạm 00:00:00 */
  onExpire?: () => void;
  /** Ngưỡng hiển thị cảnh báo đổi màu (phút, mặc định: 15 phút) */
  warningThresholdMinutes?: number;
  /** Tiêu đề tùy chỉnh thay thế cho tiêu đề đa ngôn ngữ mặc định */
  label?: string;
  /** Biến thể giao diện */
  variant?: "default" | "card" | "badge" | "inline";
  /** Kích thước hiển thị */
  size?: "sm" | "md" | "lg";
  /** ClassName bổ sung */
  className?: string;
  /** Ẩn nhãn tiêu đề khi cần tối giản */
  hideLabel?: boolean;
}

interface TimeRemaining {
  totalMs: number;
  hours: number;
  minutes: number;
  seconds: number;
  isExpired: boolean;
  isWarning: boolean;
}

const parseTargetTime = (target: string | number | Date | null | undefined): number | null => {
  if (!target) return null;
  if (typeof target === "number") return target;
  if (target instanceof Date) return target.getTime();
  const parsed = new Date(target).getTime();
  return Number.isNaN(parsed) ? null : parsed;
};

const calculateTimeRemaining = (
  targetTimeMs: number | null,
  warningThresholdMinutes: number
): TimeRemaining => {
  if (targetTimeMs === null) {
    return {
      totalMs: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      isExpired: true,
      isWarning: false,
    };
  }

  const now = Date.now();
  const diff = targetTimeMs - now;

  if (diff <= 0) {
    return {
      totalMs: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      isExpired: true,
      isWarning: false,
    };
  }

  const totalSeconds = Math.floor(diff / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const isWarning = diff <= warningThresholdMinutes * 60 * 1000;

  return {
    totalMs: diff,
    hours,
    minutes,
    seconds,
    isExpired: false,
    isWarning,
  };
};

const padZero = (num: number): string => num.toString().padStart(2, "0");

export const CountdownTimer: React.FC<CountdownTimerProps> = ({
  expiresAt,
  onExpire,
  warningThresholdMinutes = 15,
  label,
  variant = "default",
  size = "md",
  className,
  hideLabel = false,
}) => {
  let tHold: (key: string) => string;
  try {
    // eslint-disable-next-line react-hooks/rules-of-hooks
    const t = useTranslations("hold");
    tHold = (key: string) => t(key);
  } catch {
    // Graceful fallback nếu component được render ngoài context next-intl (ví dụ test cô lập)
    const fallbacks: Record<string, string> = {
      countdownLabel: "Thời gian giữ chỗ còn lại",
      warningTitle: "Sắp hết hạn giữ chỗ!",
      expiredTitle: "Đơn hàng đã hết hạn giữ chỗ",
      expiredStatus: "Đã hết hạn",
    };
    tHold = (key: string) => fallbacks[key] || key;
  }

  const targetTimeMs = React.useMemo(() => parseTargetTime(expiresAt), [expiresAt]);

  const [timeRemaining, setTimeRemaining] = React.useState<TimeRemaining>(() =>
    calculateTimeRemaining(targetTimeMs, warningThresholdMinutes)
  );

  const hasFiredExpireRef = React.useRef<boolean>(false);

  React.useEffect(() => {
    // Reset trigger flag khi expiresAt thay đổi
    hasFiredExpireRef.current = false;
    const initial = calculateTimeRemaining(targetTimeMs, warningThresholdMinutes);
    setTimeRemaining(initial);

    if (initial.isExpired) {
      hasFiredExpireRef.current = true;
      onExpire?.();
      return;
    }

    const intervalId = setInterval(() => {
      const updated = calculateTimeRemaining(targetTimeMs, warningThresholdMinutes);
      setTimeRemaining(updated);

      if (updated.isExpired) {
        clearInterval(intervalId);
        if (!hasFiredExpireRef.current) {
          hasFiredExpireRef.current = true;
          onExpire?.();
        }
      }
    }, 1000);

    return () => clearInterval(intervalId);
  }, [targetTimeMs, warningThresholdMinutes, onExpire]);

  if (targetTimeMs === null) {
    return null;
  }

  const { hours, minutes, seconds, isExpired, isWarning } = timeRemaining;
  const formattedHours = padZero(hours);
  const formattedMinutes = padZero(minutes);
  const formattedSeconds = padZero(seconds);
  const formattedTime = `${formattedHours}:${formattedMinutes}:${formattedSeconds}`;

  const displayLabel = label || (isWarning ? tHold("warningTitle") : tHold("countdownLabel"));

  // Badge Variant
  if (variant === "badge") {
    const badgeColors = isExpired
      ? "bg-rose-100 text-rose-800 border-rose-200"
      : isWarning
      ? "bg-amber-100 text-amber-900 border-amber-300 animate-pulse"
      : "bg-burgundy/10 text-burgundy border-burgundy/20";

    const badgeSize =
      size === "sm"
        ? "text-[11px] px-2 py-0.5 gap-1"
        : size === "lg"
        ? "text-sm px-3.5 py-1.5 gap-2"
        : "text-xs px-2.5 py-1 gap-1.5";

    return (
      <span
        role="timer"
        aria-live="polite"
        data-testid="countdown-timer"
        data-status={isExpired ? "expired" : isWarning ? "warning" : "active"}
        className={cn(
          "inline-flex items-center font-medium rounded-full border shadow-2xs font-mono font-semibold",
          badgeColors,
          badgeSize,
          className
        )}
      >
        {isExpired ? (
          <AlertCircle className="w-3.5 h-3.5 shrink-0 text-rose-600" />
        ) : isWarning ? (
          <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-amber-600" />
        ) : (
          <Clock className="w-3.5 h-3.5 shrink-0" />
        )}
        <span>{isExpired ? tHold("expiredStatus") : formattedTime}</span>
      </span>
    );
  }

  // Inline Variant
  if (variant === "inline") {
    const inlineColors = isExpired
      ? "text-rose-600 font-semibold"
      : isWarning
      ? "text-amber-600 font-semibold"
      : "text-burgundy font-semibold";

    return (
      <span
        role="timer"
        aria-live="polite"
        data-testid="countdown-timer"
        data-status={isExpired ? "expired" : isWarning ? "warning" : "active"}
        className={cn("inline-flex items-center gap-1.5 text-xs font-mono", inlineColors, className)}
      >
        {isExpired ? (
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
        ) : isWarning ? (
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
        ) : (
          <Clock className="w-3.5 h-3.5 shrink-0" />
        )}
        {!hideLabel && (
          <span className="font-sans font-normal text-ink-muted">
            {displayLabel}:
          </span>
        )}
        <span>{isExpired ? tHold("expiredStatus") : formattedTime}</span>
      </span>
    );
  }

  // Card Variant
  if (variant === "card") {
    const cardBg = isExpired
      ? "bg-rose-50/90 border-rose-200"
      : isWarning
      ? "bg-amber-50/90 border-amber-300"
      : "bg-white border-line";

    const cardIconBg = isExpired
      ? "bg-rose-100 text-rose-600"
      : isWarning
      ? "bg-amber-100 text-amber-700"
      : "bg-burgundy/10 text-burgundy";

    const digitBoxBg = isExpired
      ? "bg-rose-100/70 border-rose-200 text-rose-900"
      : isWarning
      ? "bg-white border-amber-300 text-amber-900 shadow-2xs"
      : "bg-ivory border-line text-ink";

    return (
      <div
        role="timer"
        aria-live="polite"
        data-testid="countdown-timer"
        data-status={isExpired ? "expired" : isWarning ? "warning" : "active"}
        className={cn(
          "rounded-2xl border p-4 sm:p-5 transition-colors shadow-2xs space-y-3",
          cardBg,
          className
        )}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className={cn("w-9 h-9 rounded-xl flex items-center justify-center shrink-0", cardIconBg)}>
              {isExpired ? (
                <AlertCircle className="w-5 h-5" />
              ) : isWarning ? (
                <AlertTriangle className="w-5 h-5 animate-pulse" />
              ) : (
                <Clock className="w-5 h-5" />
              )}
            </div>
            <div>
              <h4 className={cn("text-xs font-semibold uppercase tracking-wider", isExpired ? "text-rose-800" : isWarning ? "text-amber-800" : "text-burgundy")}>
                {displayLabel}
              </h4>
              <p className="text-[11px] text-ink-muted">
                {isExpired
                  ? tHold("expiredDescription")
                  : isWarning
                  ? tHold("warningTitle")
                  : "Hoàn tất chuyển cọc trước thời hạn để khóa lịch giữ đồ"}
              </p>
            </div>
          </div>

          <span
            className={cn(
              "px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider shrink-0",
              isExpired
                ? "bg-rose-200 text-rose-800"
                : isWarning
                ? "bg-amber-200 text-amber-900"
                : "bg-burgundy/10 text-burgundy"
            )}
          >
            {isExpired ? tHold("expiredStatus") : isWarning ? "Sắp hết hạn" : "Đang giữ slot"}
          </span>
        </div>

        {/* Digit Boxes */}
        <div className="flex items-center justify-center gap-2 pt-1 font-mono">
          <div className="flex flex-col items-center">
            <div className={cn("w-14 sm:w-16 h-12 rounded-xl border flex items-center justify-center text-xl sm:text-2xl font-bold", digitBoxBg)}>
              {formattedHours}
            </div>
            <span className="text-[10px] text-ink-muted uppercase mt-1">Giờ</span>
          </div>

          <span className="text-xl font-bold text-ink-muted -mt-3.5">:</span>

          <div className="flex flex-col items-center">
            <div className={cn("w-14 sm:w-16 h-12 rounded-xl border flex items-center justify-center text-xl sm:text-2xl font-bold", digitBoxBg)}>
              {formattedMinutes}
            </div>
            <span className="text-[10px] text-ink-muted uppercase mt-1">Phút</span>
          </div>

          <span className="text-xl font-bold text-ink-muted -mt-3.5">:</span>

          <div className="flex flex-col items-center">
            <div className={cn("w-14 sm:w-16 h-12 rounded-xl border flex items-center justify-center text-xl sm:text-2xl font-bold", digitBoxBg)}>
              {formattedSeconds}
            </div>
            <span className="text-[10px] text-ink-muted uppercase mt-1">Giây</span>
          </div>
        </div>
      </div>
    );
  }

  // Default Variant (Horizontal Pill/Box)
  const defaultBg = isExpired
    ? "bg-rose-50 border-rose-200 text-rose-800"
    : isWarning
    ? "bg-amber-50/90 border-amber-300 text-amber-900"
    : "bg-ivory border-line text-ink";

  const defaultIconColor = isExpired
    ? "text-rose-600"
    : isWarning
    ? "text-amber-600"
    : "text-burgundy";

  const defaultTimeColor = isExpired
    ? "text-rose-700 font-bold"
    : isWarning
    ? "text-amber-700 font-bold"
    : "text-burgundy font-bold";

  return (
    <div
      role="timer"
      aria-live="polite"
      data-testid="countdown-timer"
      data-status={isExpired ? "expired" : isWarning ? "warning" : "active"}
      className={cn(
        "inline-flex items-center justify-between gap-2.5 px-3.5 py-2 rounded-xl border transition-colors shadow-2xs text-xs",
        defaultBg,
        size === "sm" && "py-1.5 px-3 text-[11px]",
        size === "lg" && "py-2.5 px-4 text-sm",
        className
      )}
    >
      <div className="flex items-center gap-1.5">
        {isExpired ? (
          <AlertCircle className={cn("w-4 h-4 shrink-0", defaultIconColor)} />
        ) : isWarning ? (
          <AlertTriangle className={cn("w-4 h-4 shrink-0 animate-pulse", defaultIconColor)} />
        ) : (
          <Clock className={cn("w-4 h-4 shrink-0", defaultIconColor)} />
        )}
        {!hideLabel && (
          <span className="font-medium">
            {displayLabel}:
          </span>
        )}
      </div>

      <span className={cn("font-mono tracking-wider font-semibold", defaultTimeColor)}>
        {isExpired ? tHold("expiredStatus") : formattedTime}
      </span>
    </div>
  );
};
