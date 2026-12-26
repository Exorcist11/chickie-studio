const MILLISECONDS_PER_DAY = 86_400_000;
const MOBILE_PHONE = /^(\d{4})(\d{3})(\d{3})$/;

/** 350000 -> "350.000đ" */
export const formatVnd = (value?: number): string =>
  `${new Intl.NumberFormat("vi-VN").format(value ?? 0)}đ`;

/** "2026-11-20" hoặc "2026-11-20T08:00:00" -> "20/11/2026" */
export const formatDate = (value?: string): string => {
  const [year, month, day] = (value ?? "").slice(0, 10).split("-");
  return day ? `${day}/${month}/${year}` : (value ?? "");
};

/** "0987654321" -> "0987.654.321" */
export const formatPhone = (phone: string): string =>
  phone.replace(/\D/g, "").replace(MOBILE_PHONE, "$1.$2.$3");

/** Ngày theo giờ máy của khách (không dùng toISOString vì lệch ngày trước 7 giờ sáng). */
export const toIsoDate = (date: Date): string =>
  [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");

export const addDays = (date: Date, days: number): Date => {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
};

/** Số ngày tính tiền gồm cả ngày nhận và ngày trả, khớp với cách tính của máy chủ. */
export const countRentalDays = (start?: string, end?: string): number => {
  if (!start || !end) return 1;
  const days = (Date.parse(end) - Date.parse(start)) / MILLISECONDS_PER_DAY + 1;
  return Number.isFinite(days) ? Math.max(1, Math.round(days)) : 1;
};

/** Sản phẩm không khai báo tiền cọc thì cọc theo tỷ lệ phần trăm tiền thuê (SET-001). */
export const estimateDeposit = (
  depositPrice: number,
  rentalFee: number,
  defaultRatePercent: number
): number =>
  depositPrice > 0
    ? depositPrice
    : Math.round((rentalFee * defaultRatePercent) / 100);
