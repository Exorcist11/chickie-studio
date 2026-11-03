import { describe, it, expect, vi, beforeEach } from "vitest";
import { damageService } from "./damage.service";
import { apiClient } from "./apiClient";
import {
  DamageResponse,
  AssessDamageRequest,
  VoidDamageRequest,
  LateFeeCalculationResponse,
  DamageSummaryResponse,
} from "../types/damage";

vi.mock("./apiClient", () => ({
  apiClient: {
    get: vi.fn(),
    post: vi.fn(),
  },
}));

describe("damageService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const mockDamageResponse: DamageResponse = {
    id: 1,
    damageCode: "DMG-20261103-0001",
    bookingId: 10,
    bookingCode: "BK-20261101-0001",
    bookingItemId: 5,
    itemCode: "ITM-001",
    productName: "Váy dạ hội đỏ",
    variantSize: "M",
    variantColor: "Đỏ",
    damageType: "STAIN_HEAVY",
    feeAmount: 150000,
    description: "Vết ố trà sữa",
    evidenceImageUrl: "https://example.com/stain.jpg",
    status: "ACTIVE",
    createdBy: "staff",
    createdAt: "2026-11-03T10:00:00",
  };

  const mockSummaryResponse: DamageSummaryResponse = {
    bookingId: 10,
    bookingCode: "BK-20261101-0001",
    totalActiveDamages: 150000,
    totalDamagesCount: 1,
    damages: [mockDamageResponse],
  };

  const mockLateFeeResponse: LateFeeCalculationResponse = {
    bookingId: 10,
    bookingCode: "BK-20261101-0001",
    rentalStartDate: "2026-11-01",
    rentalEndDate: "2026-11-03",
    actualReturnTime: "2026-11-05T14:00:00",
    daysLate: 2,
    dailyRentalRate: 200000,
    suggestedLateFee: 200000,
    eligibleForGracePeriod: false,
    explanation: "Đơn thuê trễ 2 ngày",
  };

  it("assessDamage calls POST /api/admin/damages/assess and returns DamageResponse", async () => {
    const request: AssessDamageRequest = {
      bookingId: 10,
      bookingItemId: 5,
      damageType: "STAIN_HEAVY",
      feeAmount: 150000,
      description: "Vết ố trà sữa",
      evidenceImageUrl: "https://example.com/stain.jpg",
    };

    vi.mocked(apiClient.post).mockResolvedValueOnce({
      code: 200,
      message: "Thành công",
      data: mockDamageResponse,
      timestamp: "2026-11-03T10:00:00",
    });

    const result = await damageService.assessDamage(request);

    expect(apiClient.post).toHaveBeenCalledWith("/api/admin/damages/assess", request);
    expect(result).toEqual(mockDamageResponse);
  });

  it("getBookingDamages calls GET /api/admin/damages/booking/{bookingId}", async () => {
    vi.mocked(apiClient.get).mockResolvedValueOnce({
      code: 200,
      message: "Thành công",
      data: [mockDamageResponse],
      timestamp: "2026-11-03T10:00:00",
    });

    const result = await damageService.getBookingDamages(10);

    expect(apiClient.get).toHaveBeenCalledWith("/api/admin/damages/booking/10");
    expect(result).toEqual([mockDamageResponse]);
  });

  it("calculateLateFee calls GET /api/admin/damages/calculate-late-fee/{bookingId}", async () => {
    vi.mocked(apiClient.get).mockResolvedValueOnce({
      code: 200,
      message: "Thành công",
      data: mockLateFeeResponse,
      timestamp: "2026-11-03T10:00:00",
    });

    const result = await damageService.calculateLateFee(10);

    expect(apiClient.get).toHaveBeenCalledWith("/api/admin/damages/calculate-late-fee/10");
    expect(result).toEqual(mockLateFeeResponse);
  });

  it("voidDamage calls POST /api/admin/damages/{damageId}/void", async () => {
    const voidRequest: VoidDamageRequest = {
      reason: "Nhân viên chọn nhầm sản phẩm",
    };

    const voidedResponse: DamageResponse = {
      ...mockDamageResponse,
      status: "VOID",
      voidReason: "Nhân viên chọn nhầm sản phẩm",
      voidedBy: "admin",
      voidedAt: "2026-11-03T11:00:00",
    };

    vi.mocked(apiClient.post).mockResolvedValueOnce({
      code: 200,
      message: "Thành công",
      data: voidedResponse,
      timestamp: "2026-11-03T11:00:00",
    });

    const result = await damageService.voidDamage(1, voidRequest);

    expect(apiClient.post).toHaveBeenCalledWith("/api/admin/damages/1/void", voidRequest);
    expect(result).toEqual(voidedResponse);
  });

  it("getDamageSummary calls GET /api/admin/damages/summary/{bookingId}", async () => {
    vi.mocked(apiClient.get).mockResolvedValueOnce({
      code: 200,
      message: "Thành công",
      data: mockSummaryResponse,
      timestamp: "2026-11-03T10:00:00",
    });

    const result = await damageService.getDamageSummary(10);

    expect(apiClient.get).toHaveBeenCalledWith("/api/admin/damages/summary/10");
    expect(result).toEqual(mockSummaryResponse);
  });
});
