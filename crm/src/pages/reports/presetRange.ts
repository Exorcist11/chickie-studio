import { DateRange } from "../../types/report";
import { toIsoDate } from "../../utils/format";

export type RangePreset = "today" | "thisMonth" | "lastMonth" | "thisYear";

export const getPresetRange = (preset: RangePreset, today = new Date()): DateRange => {
  const year = today.getFullYear();
  const month = today.getMonth();
  switch (preset) {
    case "today":
      return { startDate: toIsoDate(today), endDate: toIsoDate(today) };
    case "lastMonth":
      return { startDate: toIsoDate(new Date(year, month - 1, 1)), endDate: toIsoDate(new Date(year, month, 0)) };
    case "thisYear":
      return { startDate: toIsoDate(new Date(year, 0, 1)), endDate: toIsoDate(today) };
    default:
      return { startDate: toIsoDate(new Date(year, month, 1)), endDate: toIsoDate(today) };
  }
};
