import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import "../../../i18n";
import { uploadService } from "../../../services/upload.service";
import { ImageUrlField } from "./ImageUrlField";

const image = (type = "image/png", size = 1) => {
  const file = new File(["x"], "a.png", { type });
  Object.defineProperty(file, "size", { value: size });
  return file;
};
const choose = (files: File[]) => fireEvent.change(screen.getByLabelText("Ảnh"), { target: { files } });

describe("ImageUrlField", () => {
  beforeEach(() => vi.restoreAllMocks());

  it("uploads up to the limit and removes images", async () => {
    const upload = vi.spyOn(uploadService, "uploadImages").mockResolvedValue(["/b.png"]);
    const onChange = vi.fn();
    render(<ImageUrlField label="Ảnh" maxCount={2} value={["/a.png"]} onChange={onChange} />);
    choose([image(), image()]);
    await waitFor(() => expect(onChange).toHaveBeenCalledWith(["/a.png", "/b.png"]));
    expect(upload.mock.calls[0][0]).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: "Xóa ảnh 1" }));
    expect(onChange).toHaveBeenLastCalledWith([]);
  });

  it("rejects wrong types and large files, and shows upload failures", async () => {
    const upload = vi.spyOn(uploadService, "uploadImages").mockRejectedValue(new Error("Máy chủ bận"));
    render(<ImageUrlField label="Ảnh" value={[]} onChange={vi.fn()} hint="Gợi ý" />);
    expect(screen.getByText("Gợi ý")).toBeInTheDocument();
    choose([]);
    choose([image("application/pdf")]);
    expect(screen.getByRole("alert")).toBeInTheDocument();
    choose([image("image/png", 6 * 1024 * 1024)]);
    expect(upload).not.toHaveBeenCalled();
    choose([image()]);
    expect(await screen.findByText("Máy chủ bận")).toBeInTheDocument();
  });
});
