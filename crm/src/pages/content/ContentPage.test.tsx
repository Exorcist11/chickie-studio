import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { mockApi, pageOf } from "../../test/mockApi";
import { renderPage } from "../../test/renderPage";
import { ContentPage } from "./ContentPage";

const auth = vi.hoisted(() => ({ role: "ROLE_ADMIN" }));
vi.mock("../../context/AuthContext", () => ({
  useAuth: () => ({ user: { role: auth.role }, hasRole: (roles: string | string[]) => [roles].flat().includes(auth.role) }),
}));

const A = "/api/admin";
const post = { id: 1, title: "Mẹo chọn váy", slug: "meo-chon-vay", thumbnailUrl: "/a.jpg", summary: "Tóm tắt", status: "DRAFT", viewsCount: 0, createdAt: "2026-01-01T00:00:00", updatedAt: "2026-01-01T00:00:00" };
const lookbook = { id: 2, title: "Hè rực rỡ", slug: "he", coverImageUrl: "/b.jpg", season: "SUMMER", isActive: true, itemCount: 1 };
const item = { id: 9, imageUrl: "/c.jpg", caption: "Biển", sortOrder: 0, hotspots: [{ x: 10, y: 20, productId: 1, productName: "Váy lụa" }] };
const review = {
  review: { id: 4, customerName: "Thư", rating: 5, comment: "Đồ đẹp lắm", images: [], isPinned: false, createdAt: "2026-01-01T00:00:00" },
  status: "PENDING_APPROVAL",
  customerPhone: "0901234567",
  bookingId: 1,
  productId: 1,
  productName: "Váy lụa",
};
const banner = { id: 6, title: "Ưu đãi Tết", desktopImageUrl: "/d.jpg", ctaLink: "/thue-trang-phuc", sortOrder: 1, startDate: null, endDate: null, isActive: true };
const routes = {
  [`GET ${A}/posts`]: pageOf([post]),
  [`GET ${A}/posts/1`]: { post, content: "## Nội dung", products: [] },
  [`POST ${A}/posts`]: {},
  [`PUT ${A}/posts/1`]: {},
  [`DELETE ${A}/posts/1`]: null,
  [`GET ${A}/lookbooks`]: [lookbook],
  [`GET ${A}/lookbooks/2`]: { ...lookbook, items: [item] },
  [`PUT ${A}/lookbooks/2`]: {},
  [`PUT ${A}/lookbooks/2/items/9`]: {},
  [`DELETE ${A}/lookbooks/2/items/9`]: null,
  [`GET ${A}/reviews`]: pageOf([review]),
  [`PATCH ${A}/reviews/4/status`]: {},
  [`GET ${A}/banners`]: [banner],
  [`PUT ${A}/banners/6`]: {},
  [`DELETE ${A}/banners/6`]: null,
  [`GET ${A}/products`]: pageOf([{ id: 1, name: "Váy lụa", rentalPrice: 100000 }]),
};
const save = () => fireEvent.click(screen.getByRole("button", { name: "Lưu thay đổi" }));

describe("ContentPage", () => {
  beforeEach(() => {
    auth.role = "ROLE_ADMIN";
  });

  it("requires a cover image for a new post and publishes an existing draft", async () => {
    const api = mockApi(routes);
    renderPage(<ContentPage />);
    fireEvent.click(screen.getByRole("button", { name: "Viết bài mới" }));
    save();
    expect(screen.getByText("Vui lòng tải lên ít nhất 1 ảnh")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Hủy" }));

    fireEvent.click(await screen.findByRole("button", { name: "Chỉnh sửa Mẹo chọn váy" }));
    fireEvent.change(await screen.findByLabelText("Trạng thái"), { target: { value: "PUBLISHED" } });
    save();
    await waitFor(() =>
      expect(api.lastCall("PUT", `${A}/posts/1`)?.body).toMatchObject({ status: "PUBLISHED", content: "## Nội dung", slug: "meo-chon-vay", thumbnailUrl: "/a.jpg" })
    );
  });

  it("deletes a post only after confirmation", async () => {
    const api = mockApi(routes);
    renderPage(<ContentPage />);
    fireEvent.click(await screen.findByRole("button", { name: "Xóa Mẹo chọn váy" }));
    fireEvent.click(screen.getByRole("button", { name: "Xác nhận" }));
    await waitFor(() => expect(api.lastCall("DELETE", `${A}/posts/1`)).toBeDefined());
  });

  it("edits a lookbook, its product pins and images", async () => {
    const api = mockApi(routes);
    renderPage(<ContentPage />);
    fireEvent.click(screen.getByRole("tab", { name: "Lookbook" }));
    fireEvent.click(await screen.findByRole("button", { name: "Chỉnh sửa Hè rực rỡ" }));
    fireEvent.change(screen.getByLabelText("Mùa / dịp"), { target: { value: "WINTER" } });
    save();
    await waitFor(() => expect(api.lastCall("PUT", `${A}/lookbooks/2`)?.body).toMatchObject({ season: "WINTER" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());

    fireEvent.click(screen.getByRole("button", { name: "Quản lý ảnh Hè rực rỡ" }));
    const list = await screen.findByRole("dialog");
    fireEvent.click(await within(list).findByRole("button", { name: "Chỉnh sửa" }));
    fireEvent.click(screen.getByRole("button", { name: "Xóa điểm ghim 1" }));
    fireEvent.click(screen.getByTestId("hotspot-canvas"), { clientX: 0, clientY: 0 });
    fireEvent.click(await screen.findByRole("button", { name: /Váy lụa/ }));
    save();
    await waitFor(() =>
      expect(api.lastCall("PUT", `${A}/lookbooks/2/items/9`)?.body).toMatchObject({ hotspots: [{ x: 0, y: 0, productId: 1 }] })
    );
    fireEvent.click(await within(list).findByRole("button", { name: "Xóa" }));
    await waitFor(() => expect(api.lastCall("DELETE", `${A}/lookbooks/2/items/9`)).toBeDefined());
  });

  it("approves reviews and needs a reason to reject", async () => {
    const api = mockApi(routes);
    renderPage(<ContentPage />);
    fireEvent.click(screen.getByRole("tab", { name: "Đánh giá" }));
    fireEvent.click(await screen.findByRole("button", { name: "Duyệt" }));
    await waitFor(() => expect(api.lastCall("PATCH", `${A}/reviews/4/status`)?.body).toMatchObject({ status: "APPROVED" }));
    fireEvent.click(screen.getByRole("button", { name: "Từ chối đánh giá" }));
    fireEvent.change(screen.getByLabelText("Lý do từ chối"), { target: { value: "Quảng cáo" } });
    fireEvent.click(screen.getByRole("button", { name: "Xác nhận" }));
    await waitFor(() =>
      expect(api.lastCall("PATCH", `${A}/reviews/4/status`)?.body).toMatchObject({ status: "REJECTED", rejectReason: "Quảng cáo" })
    );
  });

  it("checks the banner schedule and hides banners from staff", async () => {
    const api = mockApi(routes);
    const { unmount } = renderPage(<ContentPage />);
    fireEvent.click(screen.getByRole("tab", { name: "Banner" }));
    fireEvent.click(await screen.findByRole("button", { name: "Chỉnh sửa Ưu đãi Tết" }));
    fireEvent.change(screen.getByLabelText("Bắt đầu"), { target: { value: "2026-12-30T08:00" } });
    fireEvent.change(screen.getByLabelText("Kết thúc"), { target: { value: "2026-12-29T08:00" } });
    save();
    expect(screen.getByText(/phải sau thời điểm bắt đầu/)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Kết thúc"), { target: { value: "" } });
    save();
    await waitFor(() =>
      expect(api.lastCall("PUT", `${A}/banners/6`)?.body).toMatchObject({ startDate: "2026-12-30T08:00", endDate: null, mobileImageUrl: null })
    );
    unmount();
    auth.role = "ROLE_STAFF";
    renderPage(<ContentPage />);
    expect(screen.queryByRole("tab", { name: "Banner" })).not.toBeInTheDocument();
  });
});
