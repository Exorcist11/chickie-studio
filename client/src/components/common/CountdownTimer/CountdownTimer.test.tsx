import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, act } from "@testing-library/react";
import { CountdownTimer } from "./CountdownTimer";

describe("CountdownTimer Component", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-11-01T12:00:00Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("renders remaining time correctly in default variant", () => {
    // 2 hours in the future
    const futureTime = new Date("2026-11-01T14:00:00Z").toISOString();
    render(<CountdownTimer expiresAt={futureTime} />);

    const timer = screen.getByRole("timer");
    expect(timer).toBeInTheDocument();
    expect(timer).toHaveAttribute("data-status", "active");
    expect(screen.getByText("02:00:00")).toBeInTheDocument();
  });

  it("ticks and updates remaining time every second", () => {
    const futureTime = new Date("2026-11-01T12:01:00Z").toISOString();
    render(<CountdownTimer expiresAt={futureTime} />);

    expect(screen.getByText("00:01:00")).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(screen.getByText("00:00:59")).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(30000);
    });
    expect(screen.getByText("00:00:29")).toBeInTheDocument();
  });

  it("triggers warning state when remaining time is below threshold", () => {
    // 10 minutes in future (less than default 15m threshold)
    const warningTime = new Date("2026-11-01T12:10:00Z").toISOString();
    render(<CountdownTimer expiresAt={warningTime} warningThresholdMinutes={15} />);

    const timer = screen.getByRole("timer");
    expect(timer).toHaveAttribute("data-status", "warning");
    expect(screen.getByText("00:10:00")).toBeInTheDocument();
  });

  it("calls onExpire when initialized with an already expired time", () => {
    const pastTime = new Date("2026-11-01T11:59:00Z").toISOString();
    const onExpireMock = vi.fn();

    render(<CountdownTimer expiresAt={pastTime} onExpire={onExpireMock} />);

    const timer = screen.getByRole("timer");
    expect(timer).toHaveAttribute("data-status", "expired");
    expect(onExpireMock).toHaveBeenCalledTimes(1);
  });

  it("calls onExpire exactly once when timer counts down to 0", () => {
    const soonTime = new Date("2026-11-01T12:00:02Z").toISOString();
    const onExpireMock = vi.fn();

    render(<CountdownTimer expiresAt={soonTime} onExpire={onExpireMock} />);

    expect(onExpireMock).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(2000);
    });

    expect(onExpireMock).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("timer")).toHaveAttribute("data-status", "expired");

    // Advance further to ensure it doesn't trigger again
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(onExpireMock).toHaveBeenCalledTimes(1);
  });

  it("renders badge variant correctly", () => {
    const futureTime = new Date("2026-11-01T12:30:00Z").toISOString();
    render(<CountdownTimer expiresAt={futureTime} variant="badge" size="sm" />);

    const timer = screen.getByRole("timer");
    expect(timer).toHaveTextContent("00:30:00");
  });

  it("renders badge variant in expired state", () => {
    const pastTime = new Date("2026-11-01T11:00:00Z").toISOString();
    render(<CountdownTimer expiresAt={pastTime} variant="badge" size="lg" />);

    const timer = screen.getByRole("timer");
    expect(timer).toHaveAttribute("data-status", "expired");
  });

  it("renders inline variant correctly and supports hideLabel", () => {
    const futureTime = new Date("2026-11-01T13:15:30Z").toISOString();
    const { rerender } = render(
      <CountdownTimer expiresAt={futureTime} variant="inline" label="Hạn cọc" />
    );

    expect(screen.getByText(/Hạn cọc:/i)).toBeInTheDocument();
    expect(screen.getByText("01:15:30")).toBeInTheDocument();

    rerender(
      <CountdownTimer expiresAt={futureTime} variant="inline" label="Hạn cọc" hideLabel />
    );
    expect(screen.queryByText(/Hạn cọc:/i)).not.toBeInTheDocument();
  });

  it("renders card variant with digit boxes and labels", () => {
    const futureTime = new Date("2026-11-01T13:45:20Z").toISOString();
    render(<CountdownTimer expiresAt={futureTime} variant="card" />);

    const timer = screen.getByRole("timer");
    expect(timer).toHaveAttribute("data-status", "active");
    expect(screen.getByText("01")).toBeInTheDocument();
    expect(screen.getByText("45")).toBeInTheDocument();
    expect(screen.getByText("20")).toBeInTheDocument();
    expect(screen.getByText(/Giờ/i)).toBeInTheDocument();
    expect(screen.getByText(/Phút/i)).toBeInTheDocument();
    expect(screen.getByText(/Giây/i)).toBeInTheDocument();
  });

  it("renders card variant in warning state", () => {
    const soonTime = new Date("2026-11-01T12:12:00Z").toISOString();
    render(<CountdownTimer expiresAt={soonTime} variant="card" warningThresholdMinutes={15} />);

    const timer = screen.getByRole("timer");
    expect(timer).toHaveAttribute("data-status", "warning");
    expect(screen.getByText("Sắp hết hạn")).toBeInTheDocument();
  });

  it("renders card variant in expired state", () => {
    const pastTime = new Date("2026-11-01T11:00:00Z").toISOString();
    render(<CountdownTimer expiresAt={pastTime} variant="card" />);

    const timer = screen.getByRole("timer");
    expect(timer).toHaveAttribute("data-status", "expired");
  });

  it("returns null when expiresAt is null or invalid", () => {
    const { container, rerender } = render(<CountdownTimer expiresAt={null} />);
    expect(container).toBeEmptyDOMElement();

    rerender(<CountdownTimer expiresAt="invalid-date-string" />);
    expect(container).toBeEmptyDOMElement();
  });
});
