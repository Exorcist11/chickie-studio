import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import "../../../i18n";
import { SignaturePad } from "./SignaturePad";

describe("SignaturePad", () => {
  afterEach(() => vi.restoreAllMocks());

  it("returns a PNG after drawing and nothing after clearing", () => {
    const context = { beginPath: vi.fn(), moveTo: vi.fn(), lineTo: vi.fn(), stroke: vi.fn(), clearRect: vi.fn() };
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(context as unknown as null);
    vi.spyOn(HTMLCanvasElement.prototype, "toDataURL").mockReturnValue("data:image/png;base64,AA==");
    const onChange = vi.fn();
    render(<SignaturePad label="Chữ ký" onChange={onChange} />);
    const canvas = screen.getByRole("img", { name: "Chữ ký" });

    fireEvent.pointerMove(canvas);
    fireEvent.pointerUp(canvas);
    expect(context.stroke).not.toHaveBeenCalled();
    expect(onChange).not.toHaveBeenCalled();

    fireEvent.pointerDown(canvas);
    fireEvent.pointerMove(canvas);
    fireEvent.pointerUp(canvas);
    expect(context.stroke).toHaveBeenCalledOnce();
    expect(onChange).toHaveBeenLastCalledWith("data:image/png;base64,AA==");

    fireEvent.click(screen.getByRole("button", { name: "Ký lại" }));
    expect(context.clearRect).toHaveBeenCalled();
    expect(onChange).toHaveBeenLastCalledWith(undefined);
  });
});
