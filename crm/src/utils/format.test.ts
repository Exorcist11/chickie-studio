import { describe, expect, it } from "vitest";
import { addDays, formatCurrency, formatDate, formatDateTime, toIsoDate } from "./format";

describe("format utils", () => {
  it("formats money and empty values", () => {
    expect(formatCurrency(1200000)).toContain("1.200.000");
    expect(formatCurrency(null)).toContain("0");
    expect(formatDate(undefined)).toBe("-");
    expect(formatDateTime("")).toBe("-");
  });

  it("formats dates without shifting time zones", () => {
    expect(formatDate("2026-12-26")).toBe("26/12/2026");
    expect(formatDateTime("2026-12-26T09:05:00")).toBe("09:05 26/12/2026");
    expect(toIsoDate(new Date(2026, 0, 5, 1, 0))).toBe("2026-01-05");
    expect(toIsoDate(addDays(new Date(2026, 11, 31), 1))).toBe("2027-01-01");
  });
});
