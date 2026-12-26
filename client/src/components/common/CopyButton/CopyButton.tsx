"use client";

import * as React from "react";
import { Check, Copy } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/cn";

const COPIED_FEEDBACK_MS = 2000;

export interface CopyButtonProps {
  value: string;
  /** Tên cho trình đọc màn hình, ví dụ "Sao chép số tài khoản" */
  label: string;
  className?: string;
}

export const CopyButton: React.FC<CopyButtonProps> = ({ value, label, className }) => {
  const t = useTranslations("common");
  const [isCopied, setIsCopied] = React.useState(false);

  React.useEffect(() => {
    if (!isCopied) return;
    const timer = setTimeout(() => setIsCopied(false), COPIED_FEEDBACK_MS);
    return () => clearTimeout(timer);
  }, [isCopied]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setIsCopied(true);
    } catch {
      // Trình duyệt chặn clipboard: khách vẫn có thể tự bôi đen để chép
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={label}
      title={label}
      className={cn(
        "shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white border border-line text-xs font-medium text-burgundy hover:bg-burgundy/5 transition-colors",
        className
      )}
    >
      {isCopied ? (
        <Check className="w-3.5 h-3.5 text-success" aria-hidden="true" />
      ) : (
        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
      )}
      <span aria-live="polite">{isCopied ? t("copied") : t("copy")}</span>
    </button>
  );
};
