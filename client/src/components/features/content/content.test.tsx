import * as React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { trackBooking } from "@/lib/api/booking";
import { createReview } from "@/lib/api/content";
import { ApiError } from "@/lib/api/http";
import { uploadImage } from "@/lib/api/upload";
import { mockBooking } from "@/test/fixtures";
import { Lookbook, PostSummary, Review } from "@/types/content";
import {
  extractHeadings,
  ImageHotspot,
  LookbookCard,
  MarkdownContent,
  PostCard,
  ProductReviewsSection,
  ReviewForm,
} from ".";

vi.mock("@/lib/api/booking", () => ({ trackBooking: vi.fn() }));
vi.mock("@/lib/api/content", () => ({ createReview: vi.fn() }));
vi.mock("@/lib/api/upload", () => ({ uploadImage: vi.fn() }));

describe("bài viết markdown", () => {
  const MARKDOWN = [
    "# Tên bài", "## Chọn **váy** Đẹp", "### Theo [dáng](/x) người", "```", "## không phải mục", "```",
    "[Trong web](/products) và [ngoài web](https://example.com)", "![Ảnh](/uploads/images/a.jpg)",
    "<script>alert(1)</script>",
  ].join("\n\n");

  it("mục lục trỏ đúng tới tiêu đề và bỏ qua khối mã", () => {
    const headings = extractHeadings(MARKDOWN);
    expect(headings).toEqual([
      { id: "chon-vay-dep", text: "Chọn váy Đẹp", level: 2 },
      { id: "theo-dang-nguoi", text: "Theo dáng người", level: 3 },
    ]);
    const { container } = render(<MarkdownContent content={MARKDOWN} />);
    headings.forEach(({ id }) => expect(container.querySelector(`#${id}`)).not.toBeNull());
  });

  it("không chèn HTML thô và chỉ mở tab mới cho liên kết ngoài", () => {
    const { container } = render(<MarkdownContent content={MARKDOWN} />);
    expect(container.querySelector("script")).toBeNull();
    expect(container.querySelector("h1")).toBeNull();
    expect(screen.getByRole("link", { name: "ngoài web" })).toHaveAttribute("target", "_blank");
    expect(screen.getByRole("link", { name: "Trong web" })).not.toHaveAttribute("target");
    expect(screen.getByAltText("Ảnh")).toBeInTheDocument();
  });
});

const LOOKBOOK: Lookbook = {
  id: 1, title: "Xuân rực rỡ", slug: "xuan", season: "SPRING", itemCount: 1, items: [],
};

describe("thẻ bài viết và lookbook", () => {
  it("liên kết tới trang chi tiết", () => {
    const post = {
      id: 1, title: "Chọn váy", slug: "chon-vay", summary: "Mẹo hay", viewsCount: 0,
      createdAt: "2026-11-20T00:00:00", updatedAt: "2026-11-20T00:00:00",
    } satisfies PostSummary;
    render(<PostCard post={post} />);
    expect(screen.getByRole("link")).toHaveAttribute("href", "/blog/chon-vay");
    expect(screen.getByText("20/11/2026")).toBeInTheDocument();
  });

  it("chỉ hiện mùa đã biết", () => {
    const { rerender } = render(<LookbookCard lookbook={LOOKBOOK} />);
    expect(screen.getByText("Mùa xuân")).toBeInTheDocument();
    rerender(<LookbookCard lookbook={{ ...LOOKBOOK, season: "LẠ" }} />);
    expect(screen.queryByText("Mùa xuân")).not.toBeInTheDocument();
  });
});

describe("ImageHotspot", () => {
  const item = {
    id: 1, imageUrl: "/uploads/images/look.jpg", caption: "Dạo phố", sortOrder: 0,
    hotspots: [{ x: 33.3, y: 60, productId: 5, productName: "Váy đỏ", productSlug: "vay-do", rentalPrice: 200000 }],
  };

  it("giữ đúng tọa độ và mở, đóng thẻ sản phẩm bằng chuột lẫn bàn phím", () => {
    const { container } = render(<ImageHotspot item={item} />);
    const pin = screen.getByRole("button", { name: "Xem sản phẩm Váy đỏ" });
    expect(container.querySelector("circle")).toHaveAttribute("cx", "33.3%");
    fireEvent.click(pin);
    expect(screen.getByRole("link", { name: "Xem & thuê" })).toHaveAttribute("href", "/products/vay-do");
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    fireEvent.keyDown(pin, { key: "Enter" });
    expect(screen.getByRole("link")).toBeInTheDocument();
    fireEvent.keyDown(pin, { key: "a" });
    fireEvent.keyDown(pin, { key: " " });
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });
});

const REVIEW: Review = {
  id: 1, customerName: "Mai", rating: 5, comment: "Váy rất đẹp", images: ["/uploads/images/r.jpg"],
  adminReply: "Cảm ơn bạn", createdAt: "2026-11-20T00:00:00",
};

describe("ProductReviewsSection", () => {
  it("không hiện điểm khi chưa có đánh giá", () => {
    render(<ProductReviewsSection data={{ averageRating: 0, totalReviews: 0, reviews: [] }} />);
    expect(screen.getByText("Sản phẩm chưa có đánh giá nào.")).toBeInTheDocument();
    expect(screen.queryByText("0.0")).not.toBeInTheDocument();
  });

  it("lọc đánh giá có ảnh và phóng to ảnh", async () => {
    const user = userEvent.setup();
    const data = {
      averageRating: 4.5, totalReviews: 2,
      reviews: [REVIEW, { ...REVIEW, id: 2, rating: 4, comment: "Giao nhanh", images: [], adminReply: undefined }],
    };
    const { container } = render(<ProductReviewsSection data={data} />);
    expect(await axe(container)).toHaveNoViolations();
    expect(screen.getByRole("progressbar", { name: "5 sao: 1 đánh giá" })).toHaveAttribute("value", "1");
    await user.click(screen.getByRole("button", { name: "Có hình ảnh" }));
    expect(screen.queryByText("Giao nhanh")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Phóng to ảnh đánh giá" }));
    expect(screen.getByAltText("Ảnh từ khách hàng")).toBeInTheDocument();
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByAltText("Ảnh từ khách hàng")).not.toBeInTheDocument());
  });
});

describe("ReviewForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    URL.createObjectURL = vi.fn(() => "blob:anh");
  });

  it("kiểm tra dữ liệu, cho chọn món, tải ảnh rồi gửi", async () => {
    const user = userEvent.setup();
    const [item] = mockBooking.items;
    vi.mocked(trackBooking).mockResolvedValue({
      ...mockBooking,
      items: [item, { ...item, id: 202, productId: 2, productName: "Áo dài" }, { ...item, id: 203 }],
    });
    vi.mocked(uploadImage).mockResolvedValue("/uploads/images/r.jpg");
    vi.mocked(createReview)
      .mockRejectedValueOnce(new ApiError("Đơn chưa hoàn tất", 400))
      .mockResolvedValueOnce(REVIEW);
    const { container } = render(<ReviewForm initialCode="BK20261110-8888" />);
    const submit = screen.getByRole("button", { name: "Gửi đánh giá" });
    await user.click(submit);
    expect(await screen.findByText("Vui lòng chọn số sao")).toBeInTheDocument();
    expect(screen.getByText("Vui lòng viết ít nhất 10 ký tự")).toBeInTheDocument();

    await user.type(screen.getByLabelText(/Số điện thoại đặt đơn/), "0912345678");
    await user.tab();
    const select = await screen.findByLabelText("Sản phẩm muốn đánh giá");
    expect(select.querySelectorAll("option")).toHaveLength(2);
    fireEvent.change(select, { target: { value: "2" } });
    await user.click(screen.getByRole("radio", { name: "4 sao" }));
    await user.type(screen.getByLabelText(/Cảm nhận của bạn/), "Váy đẹp và rất vừa người");
    await user.upload(
      container.querySelector('input[type="file"]') as HTMLInputElement,
      new File(["x"], "r.jpg", { type: "image/jpeg" })
    );
    await user.click(submit);
    expect(await screen.findByText("Đơn chưa hoàn tất")).toBeInTheDocument();
    await user.click(submit);
    expect(await screen.findByText("Cảm ơn bạn đã đánh giá!")).toBeInTheDocument();
    expect(createReview).toHaveBeenLastCalledWith({
      bookingCode: "BK20261110-8888", phone: "0912345678", rating: 4, productId: 2,
      comment: "Váy đẹp và rất vừa người", images: ["/uploads/images/r.jpg"],
    });
  });

  it("vẫn cho gửi khi không đọc được danh sách món", async () => {
    const user = userEvent.setup();
    vi.mocked(trackBooking).mockRejectedValue(new ApiError("", 404));
    render(<ReviewForm initialCode="BK1" />);
    await user.type(screen.getByLabelText(/Số điện thoại đặt đơn/), "0912345678");
    await user.tab();
    await waitFor(() => expect(trackBooking).toHaveBeenCalled());
    expect(screen.queryByLabelText("Sản phẩm muốn đánh giá")).not.toBeInTheDocument();
  });
});
