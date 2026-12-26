import * as React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { confirmHandover, getHandovers } from "@/lib/api/booking";
import { ApiError } from "@/lib/api/http";
import { Handover } from "@/types/booking";
import { HandoverCard } from "./HandoverCard";

vi.mock("@/lib/api/booking", () => ({ confirmHandover: vi.fn(), getHandovers: vi.fn() }));

const DELIVERY: Handover = {
  id: 5,
  type: "DELIVERY",
  evidenceImages: ["/uploads/images/a.jpg"],
  staffNote: "Đủ phụ kiện",
  createdAt: "2026-11-20T09:00:00",
};

describe("HandoverCard", () => {
  beforeEach(() => vi.clearAllMocks());

  it("không hiện gì khi chưa có biên bản", async () => {
    vi.mocked(getHandovers).mockResolvedValue([]);
    const { container } = render(<HandoverCard bookingCode="BK1" phone="0912345678" />);
    await waitFor(() => expect(getHandovers).toHaveBeenCalled());
    expect(container).toBeEmptyDOMElement();
  });

  it("chỉ cho xác nhận biên bản giao mới nhất", async () => {
    const user = userEvent.setup();
    vi.mocked(getHandovers).mockResolvedValue([
      DELIVERY,
      { ...DELIVERY, id: 4, evidenceImages: [] },
      { ...DELIVERY, id: 9, type: "RETURN", evidenceImages: [] },
    ]);
    vi.mocked(confirmHandover)
      .mockRejectedValueOnce(new ApiError("", 0))
      .mockResolvedValueOnce({ ...DELIVERY, customerConfirmedAt: "2026-11-21T10:00:00" });
    render(<HandoverCard bookingCode="BK1" phone="0912345678" />);

    const button = await screen.findByRole("button", { name: "Tôi đã nhận đủ đồ" });
    await user.click(button);
    expect(await screen.findByRole("alert")).toHaveTextContent("Không xác nhận được");
    await user.click(button);
    expect(await screen.findByText("Bạn đã xác nhận lúc 21/11/2026")).toBeInTheDocument();
    expect(button).not.toBeInTheDocument();
  });

  it("báo lỗi khi không tải được", async () => {
    vi.mocked(getHandovers).mockRejectedValue(new ApiError("Lỗi máy chủ", 500));
    render(<HandoverCard bookingCode="BK1" phone="0912345678" />);
    expect(await screen.findByRole("alert")).toHaveTextContent("Lỗi máy chủ");
  });
});
