import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  useBookingDamagesQuery,
  useDamageSummaryQuery,
  useCalculateLateFeeQuery,
  useAssessDamageMutation,
  useVoidDamageMutation,
} from "./useDamage";
import { damageService } from "../../services/damage.service";
import { damageKeys } from "./damageKeys";
import { paymentKeys } from "./paymentKeys";
import { bookingKeys } from "./bookingKeys";
import {
  DamageResponse,
  AssessDamageRequest,
  VoidDamageRequest,
  LateFeeCalculationResponse,
  DamageSummaryResponse,
} from "../../types/damage";

vi.mock("../../services/damage.service", () => ({
  damageService: {
    getBookingDamages: vi.fn(),
    getDamageSummary: vi.fn(),
    calculateLateFee: vi.fn(),
    assessDamage: vi.fn(),
    voidDamage: vi.fn(),
  },
}));

describe("useDamage hooks", () => {
  let queryClient: QueryClient;

  const mockDamage: DamageResponse = {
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

  const mockSummary: DamageSummaryResponse = {
    bookingId: 10,
    bookingCode: "BK-20261101-0001",
    totalActiveDamages: 150000,
    totalDamagesCount: 1,
    damages: [mockDamage],
  };

  const mockLateFee: LateFeeCalculationResponse = {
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

  beforeEach(() => {
    vi.clearAllMocks();
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    });
  });

  const createWrapper = () => {
    return ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
  };

  it("useBookingDamagesQuery fetches damages when enabled", async () => {
    vi.mocked(damageService.getBookingDamages).mockResolvedValueOnce([mockDamage]);

    const { result } = renderHook(() => useBookingDamagesQuery(10), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });

    expect(result.current.data).toEqual([mockDamage]);
    expect(damageService.getBookingDamages).toHaveBeenCalledWith(10);
  });

  it("useDamageSummaryQuery fetches summary when enabled", async () => {
    vi.mocked(damageService.getDamageSummary).mockResolvedValueOnce(mockSummary);

    const { result } = renderHook(() => useDamageSummaryQuery(10), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });

    expect(result.current.data).toEqual(mockSummary);
    expect(damageService.getDamageSummary).toHaveBeenCalledWith(10);
  });

  it("useCalculateLateFeeQuery fetches calculation when enabled", async () => {
    vi.mocked(damageService.calculateLateFee).mockResolvedValueOnce(mockLateFee);

    const { result } = renderHook(() => useCalculateLateFeeQuery(10), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });

    expect(result.current.data).toEqual(mockLateFee);
    expect(damageService.calculateLateFee).toHaveBeenCalledWith(10);
  });

  it("useAssessDamageMutation assesses damage and invalidates appropriate caches", async () => {
    vi.mocked(damageService.assessDamage).mockResolvedValueOnce(mockDamage);
    const invalidateSpy = vi.spyOn(queryClient, "invalidateQueries");

    const { result } = renderHook(() => useAssessDamageMutation(10), {
      wrapper: createWrapper(),
    });

    const request: AssessDamageRequest = {
      bookingId: 10,
      bookingItemId: 5,
      damageType: "STAIN_HEAVY",
      feeAmount: 150000,
    };

    await result.current.mutateAsync(request);

    expect(damageService.assessDamage).toHaveBeenCalledWith(request);
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: damageKeys.booking(10) });
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: damageKeys.summary(10) });
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: damageKeys.lateFee(10) });
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: paymentKeys.depositBalance(10) });
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: paymentKeys.summary(10) });
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: bookingKeys.all });
  });

  it("useVoidDamageMutation voids damage and invalidates appropriate caches", async () => {
    const voidedDamage: DamageResponse = {
      ...mockDamage,
      status: "VOID",
      voidReason: "Hủy biên bản do nhầm lẫn",
    };
    vi.mocked(damageService.voidDamage).mockResolvedValueOnce(voidedDamage);
    const invalidateSpy = vi.spyOn(queryClient, "invalidateQueries");

    const { result } = renderHook(() => useVoidDamageMutation(10), {
      wrapper: createWrapper(),
    });

    const voidRequest: VoidDamageRequest = {
      reason: "Hủy biên bản do nhầm lẫn",
    };

    await result.current.mutateAsync({ damageId: 1, data: voidRequest });

    expect(damageService.voidDamage).toHaveBeenCalledWith(1, voidRequest);
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: damageKeys.booking(10) });
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: damageKeys.summary(10) });
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: damageKeys.lateFee(10) });
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: paymentKeys.depositBalance(10) });
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: paymentKeys.summary(10) });
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: damageKeys.all });
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: bookingKeys.all });
  });
});
