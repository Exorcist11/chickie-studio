import { describe, expect, it } from "vitest";
import {
  addDays, countRentalDays, estimateDeposit, formatDate, formatPhone, formatVnd, toIsoDate,
} from "./format";
import { buildPageMetadata, toJsonLd } from "./seo";

describe("format", () => {
  it("tính cả ngày nhận và ngày trả", () => {
    expect(countRentalDays("2026-11-10", "2026-11-10")).toBe(1);
    expect(countRentalDays("2026-11-10", "2026-11-12")).toBe(3);
    expect(countRentalDays("2026-11-12", "2026-11-10")).toBe(1);
    expect(countRentalDays("", "2026-11-10")).toBe(1);
    expect(countRentalDays("sai", "sai")).toBe(1);
  });

  it("ước tính cọc theo tỷ lệ khi sản phẩm không khai báo cọc", () => {
    expect(estimateDeposit(500000, 100, 50)).toBe(500000);
    expect(estimateDeposit(0, 200001, 50)).toBe(100001);
  });

  it("định dạng tiền, ngày và số điện thoại", () => {
    expect(formatVnd(350000)).toBe("350.000đ");
    expect(formatVnd()).toBe("0đ");
    expect(formatDate("2026-11-20T08:00:00")).toBe("20/11/2026");
    expect(formatDate()).toBe("");
    expect(formatPhone("0987654321")).toBe("0987.654.321");
    expect(toIsoDate(addDays(new Date(2026, 11, 31, 1), 1))).toBe("2027-01-01");
  });
});

describe("seo", () => {
  it("đặt canonical và hreflang theo ngôn ngữ", () => {
    const metadata = buildPageMetadata({ locale: "en", path: "/blog", title: "Blog", description: "a".repeat(200) });
    expect(metadata.alternates?.canonical).toBe("/en/blog");
    expect(metadata.alternates?.languages).toMatchObject({ vi: "/vi/blog", "x-default": "/vi/blog" });
    expect(metadata.description).toHaveLength(160);
  });

  it("không cho nội dung đóng thẻ script", () => {
    expect(toJsonLd({ name: "</script>" })).not.toContain("</script>");
  });
});
