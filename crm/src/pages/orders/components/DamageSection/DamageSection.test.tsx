import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { DamageSection } from "./DamageSection";
import { damageService } from "../../../../services/damage.service";
import { useAuth } from "../../../../context/AuthContext";
import { DamageResponse, DamageSummaryResponse } from "../../../../types/damage";
import "../../../../i18n";

vi.mock("../../../../services/damage.service", () => ({
  damageService: {
    getDamageSummary: vi.fn(),
  },
}));

vi.mock("../../../../context/AuthContext", () => ({
  useAuth: vi.fn(),
}));

describe("DamageSection", () => {
  let queryClient: QueryClient;

  const mockDamage: DamageResponse = {
    id: 1,
    damageCode: "DMG-20261103-0001",
    bookingId: 10,
    bookingCode: "BK-20261101-0001",
    bookingItemId: 5,
    itemCode: "ITM-001",
    productName: "Đầm dạ hội đỏ",
    damageType: "STAIN_HEAVY",
    feeAmount: 150000,
    evidenceImageUrl: "https://example.com/stain.jpg",
    status: "ACTIVE",
    createdBy: "staff_chic",
    createdAt: "2026-11-03T10:00:00",
  };

  const defaultProps = {
    bookingId: 10,
    bookingCode: "BK-20261101-0001",
    bookingStatus: "RETURNED",
    onOpenAddModal: vi.fn(),
    onOpenVoidModal: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    });

    vi.mocked(useAuth).mockReturnValue({
      user: {
        id: 1,
        username: "admin",
        role: "ROLE_ADMIN",
        fullName: "Admin Chic",
        email: "admin@chickie.com",
        status: "ACTIVE",
      },
      login: vi.fn(),
      logout: vi.fn(),
      isAuthenticated: true,
      hasRole: vi.fn().mockReturnValue(true),
      isLoading: false,
    });
  });

  const renderComponent = (props = defaultProps) => {
    return render(
      <QueryClientProvider client={queryClient}>
        <DamageSection {...props} />
      </QueryClientProvider>
    );
  };

  it("renders empty state when there are no damages", async () => {
    vi.mocked(damageService.getDamageSummary).mockResolvedValueOnce({
      bookingId: 10,
      bookingCode: "BK-20261101-0001",
      totalActiveDamages: 0,
      totalDamagesCount: 0,
      damages: [],
    });

    renderComponent();

    expect(await screen.findByText(/Chưa có biên bản hư hại hoặc phụ phí nào/i)).toBeInTheDocument();
  });

  it("triggers onOpenAddModal when clicking + Ghi nhận phụ phí button", async () => {
    vi.mocked(damageService.getDamageSummary).mockResolvedValueOnce({
      bookingId: 10,
      bookingCode: "BK-20261101-0001",
      totalActiveDamages: 0,
      totalDamagesCount: 0,
      damages: [],
    });

    renderComponent();

    const addBtn = await screen.findByRole("button", { name: /Ghi nhận phụ phí \/ Hư hại/i });
    fireEvent.click(addBtn);

    expect(defaultProps.onOpenAddModal).toHaveBeenCalled();
  });

  it("renders damage table with item details, fee amount, and thumbnail", async () => {
    vi.mocked(damageService.getDamageSummary).mockResolvedValueOnce({
      bookingId: 10,
      bookingCode: "BK-20261101-0001",
      totalActiveDamages: 150000,
      totalDamagesCount: 1,
      damages: [mockDamage],
    });

    renderComponent();

    expect(await screen.findByText("DMG-20261103-0001")).toBeInTheDocument();
    expect(screen.getByText(/Đầm dạ hội đỏ/i)).toBeInTheDocument();
    expect(screen.getAllByText("150.000 ₫").length).toBe(2);
    expect(screen.getByText("Ố bẩn nặng cần giặt khô tẩy điểm")).toBeInTheDocument();
    expect(screen.getByText("staff_chic")).toBeInTheDocument();
    expect(screen.getByAltText("Damage evidence")).toBeInTheDocument();
  });

  it("opens and closes evidence lightbox modal when thumbnail is clicked", async () => {
    vi.mocked(damageService.getDamageSummary).mockResolvedValueOnce({
      bookingId: 10,
      bookingCode: "BK-20261101-0001",
      totalActiveDamages: 150000,
      totalDamagesCount: 1,
      damages: [mockDamage],
    });

    renderComponent();

    const thumbBtn = await screen.findByRole("button", { name: "preview-evidence-DMG-20261103-0001" });
    fireEvent.click(thumbBtn);

    expect(screen.getByText("Ảnh chụp bằng chứng hiện trạng")).toBeInTheDocument();
    expect(screen.getByAltText("Evidence full view")).toBeInTheDocument();

    const closeBtn = screen.getByRole("button", { name: "close-modal" });
    fireEvent.click(closeBtn);

    expect(screen.queryByAltText("Evidence full view")).not.toBeInTheDocument();
  });

  it("shows void button for Admin and triggers onOpenVoidModal", async () => {
    vi.mocked(damageService.getDamageSummary).mockResolvedValueOnce({
      bookingId: 10,
      bookingCode: "BK-20261101-0001",
      totalActiveDamages: 150000,
      totalDamagesCount: 1,
      damages: [mockDamage],
    });

    renderComponent();

    const voidBtn = await screen.findByRole("button", { name: "void-damage-DMG-20261103-0001" });
    fireEvent.click(voidBtn);

    expect(defaultProps.onOpenVoidModal).toHaveBeenCalledWith(mockDamage);
  });

  it("does not render void button for non-admin staff", async () => {
    vi.mocked(useAuth).mockReturnValue({
      user: {
        id: 2,
        username: "staff",
        role: "ROLE_STAFF",
        fullName: "Staff Chic",
        email: "staff@chickie.com",
        status: "ACTIVE",
      },
      login: vi.fn(),
      logout: vi.fn(),
      isAuthenticated: true,
      hasRole: vi.fn().mockReturnValue(false),
      isLoading: false,
    });

    vi.mocked(damageService.getDamageSummary).mockResolvedValueOnce({
      bookingId: 10,
      bookingCode: "BK-20261101-0001",
      totalActiveDamages: 150000,
      totalDamagesCount: 1,
      damages: [mockDamage],
    });

    renderComponent();

    await screen.findByText("DMG-20261103-0001");
    expect(screen.queryByRole("button", { name: "void-damage-DMG-20261103-0001" })).not.toBeInTheDocument();
  });
});
