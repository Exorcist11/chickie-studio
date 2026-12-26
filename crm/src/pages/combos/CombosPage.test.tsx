import { fireEvent, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { mockApi, pageOf } from "../../test/mockApi";
import { renderPage } from "../../test/renderPage";
import { CombosPage } from "./CombosPage";

const auth = vi.hoisted(() => ({ role: "ROLE_ADMIN" }));
vi.mock("../../context/AuthContext", () => ({
  useAuth: () => ({ user: { role: auth.role }, hasRole: (roles: string | string[]) => [roles].flat().includes(auth.role) }),
}));

const PATH = "/api/admin/combos";
const combo = {
  id: 3,
  name: "Combo cưới",
  slug: "combo-cuoi",
  rentalPrice: 500000,
  depositPrice: 700000,
  originalPrice: 600000,
  savings: 100000,
  itemsCount: 2,
  isActive: true,
  products: [
    { id: 1, name: "Váy lụa" },
    { id: 2, name: "Khăn voan" },
  ],
};
const routes = {
  [`GET ${PATH}`]: [combo],
  [`POST ${PATH}`]: combo,
  [`PUT ${PATH}/3`]: combo,
  [`DELETE ${PATH}/3`]: null,
  "GET /api/admin/products": pageOf([
    { id: 1, name: "Váy lụa", rentalPrice: 300000 },
    { id: 8, name: "Giày cao gót", rentalPrice: 50000 },
  ]),
};

describe("CombosPage", () => {
  beforeEach(() => {
    auth.role = "ROLE_ADMIN";
  });

  it("needs at least two products to create a combo", async () => {
    const api = mockApi(routes);
    renderPage(<CombosPage />);
    fireEvent.click(screen.getByRole("button", { name: "Tạo combo" }));
    fireEvent.change(screen.getByLabelText("Tên combo"), { target: { value: "Combo mới" } });
    fireEvent.click(await screen.findByRole("button", { name: /Váy lụa/ }));
    fireEvent.click(screen.getByRole("button", { name: "Lưu thay đổi" }));
    expect(screen.getByText("Combo cần ít nhất 2 sản phẩm")).toBeInTheDocument();
    expect(api.lastCall("POST", PATH)).toBeUndefined();
  });

  it("edits products while keeping the public link", async () => {
    const api = mockApi(routes);
    renderPage(<CombosPage />);
    fireEvent.click(await screen.findByRole("button", { name: "Chỉnh sửa Combo cưới" }));
    fireEvent.click(screen.getByRole("button", { name: "Bỏ chọn Khăn voan" }));
    fireEvent.click(await screen.findByRole("button", { name: /Giày cao gót/ }));
    fireEvent.click(screen.getByRole("button", { name: "Lưu thay đổi" }));
    await waitFor(() => expect(api.lastCall("PUT", `${PATH}/3`)?.body).toMatchObject({ slug: "combo-cuoi", productIds: [1, 8] }));
  });

  it("asks before deleting and hides writes from staff", async () => {
    const api = mockApi(routes);
    const { unmount } = renderPage(<CombosPage />);
    fireEvent.click(await screen.findByRole("button", { name: "Xóa Combo cưới" }));
    expect(api.lastCall("DELETE", `${PATH}/3`)).toBeUndefined();
    fireEvent.click(screen.getByRole("button", { name: "Xác nhận" }));
    await waitFor(() => expect(api.lastCall("DELETE", `${PATH}/3`)).toBeDefined());
    unmount();

    auth.role = "ROLE_STAFF";
    renderPage(<CombosPage />);
    await screen.findByText("Combo cưới");
    expect(screen.queryByRole("button", { name: "Tạo combo" })).not.toBeInTheDocument();
  });
});
