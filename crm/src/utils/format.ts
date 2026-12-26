const currencyFormatter = new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" });

export const formatCurrency = (value?: number | null): string => currencyFormatter.format(value ?? 0);

/** "2026-12-26" hoặc "2026-12-26T10:00:00" -> "26/12/2026"; không qua Date để tránh lệch múi giờ. */
export const formatDate = (value?: string | null): string => {
  if (!value) return "-";
  const [year, month, day] = value.slice(0, 10).split("-");
  return `${day}/${month}/${year}`;
};

export const formatDateTime = (value?: string | null): string =>
  value ? `${value.slice(11, 16)} ${formatDate(value)}` : "-";

/** Ngày theo giờ máy người dùng; toISOString() trả ngày UTC nên sai trước 7 giờ sáng ở Việt Nam. */
export const toIsoDate = (date: Date): string => {
  const pad = (part: number) => String(part).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

export const addDays = (date: Date, days: number): Date =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
