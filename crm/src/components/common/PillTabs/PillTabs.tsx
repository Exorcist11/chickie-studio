import React from "react";
import { cn } from "../../../lib/cn";

export interface PillTabsProps<T extends string> {
  label: string;
  tabs: { key: T; label: string; count?: number }[];
  value: T;
  onChange: (key: T) => void;
}

/** Dãy tab lọc dạng viên thuốc dùng ở đầu các màn hình danh sách. */
export const PillTabs = <T extends string>({ label, tabs, value, onChange }: PillTabsProps<T>) => (
  <div role="tablist" aria-label={label} className="flex flex-wrap gap-2">
    {tabs.map((tab) => (
      <button
        key={tab.key}
        type="button"
        role="tab"
        aria-selected={value === tab.key}
        onClick={() => onChange(tab.key)}
        className={cn(
          "rounded-full border px-4 py-1.5 text-sm font-medium transition-colors",
          value === tab.key ? "border-burgundy bg-burgundy text-warm-white" : "border-line bg-white text-ink hover:bg-ivory"
        )}
      >
        {tab.label}
        {tab.count !== undefined && <span className="ml-2 opacity-80">{tab.count}</span>}
      </button>
    ))}
  </div>
);
