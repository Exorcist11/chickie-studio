import { describe, it, expect } from "vitest";
import { damageKeys } from "./damageKeys";

describe("damageKeys", () => {
  it("generates correct query key hierarchies", () => {
    expect(damageKeys.all).toEqual(["damages"]);
    expect(damageKeys.bookings()).toEqual(["damages", "booking"]);
    expect(damageKeys.booking(123)).toEqual(["damages", "booking", 123]);
    expect(damageKeys.summaries()).toEqual(["damages", "summary"]);
    expect(damageKeys.summary(123)).toEqual(["damages", "summary", 123]);
    expect(damageKeys.lateFees()).toEqual(["damages", "late-fee"]);
    expect(damageKeys.lateFee(123)).toEqual(["damages", "late-fee", 123]);
  });
});
