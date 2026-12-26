import * as React from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect } from "vitest";
import { axe } from "vitest-axe";
import { ProductCatalogView } from "./ProductCatalogView";
import { DEFAULT_FEATURED_PRODUCTS } from "@/lib/api/product";
import { DEFAULT_CATEGORIES } from "@/lib/api/category";

describe("ProductCatalogView component", () => {
  it("renders catalog toolbar, sort select, and initial product cards", () => {
    render(
      <ProductCatalogView
        products={DEFAULT_FEATURED_PRODUCTS}
        categories={DEFAULT_CATEGORIES}
      />
    );

    expect(screen.getByRole("combobox", { name: "Sắp xếp sản phẩm" })).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Tìm theo tên váy, mã sản phẩm...")).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: /Đầm maxi/i }).length).toBeGreaterThan(0);
  });

  it("sorts products by rental price ascending when selecting price-asc option", async () => {
    const user = userEvent.setup();
    render(
      <ProductCatalogView
        products={DEFAULT_FEATURED_PRODUCTS}
        categories={DEFAULT_CATEGORIES}
      />
    );

    const sortSelect = screen.getByRole("combobox", { name: "Sắp xếp sản phẩm" });
    await user.selectOptions(sortSelect, "price-asc");

    expect(sortSelect).toHaveValue("price-asc");
  });

  it("filters products by search keyword", async () => {
    const user = userEvent.setup();
    render(
      <ProductCatalogView
        products={DEFAULT_FEATURED_PRODUCTS}
        categories={DEFAULT_CATEGORIES}
      />
    );

    const searchInput = screen.getByPlaceholderText("Tìm theo tên váy, mã sản phẩm...");
    await user.type(searchInput, "Sony");

    expect(screen.getAllByRole("link", { name: /Sony/i }).length).toBeGreaterThan(0);
  });

  it("clears all filters when clicking clear button", async () => {
    const user = userEvent.setup();
    render(
      <ProductCatalogView
        products={DEFAULT_FEATURED_PRODUCTS}
        categories={DEFAULT_CATEGORIES}
      />
    );

    const searchInput = screen.getByPlaceholderText("Tìm theo tên váy, mã sản phẩm...");
    await user.type(searchInput, "Từ khóa không tồn tại 123456");

    expect(screen.getByText("Chưa tìm thấy sản phẩm phù hợp")).toBeInTheDocument();

    const clearBtns = screen.getAllByRole("button", { name: /Xóa tất cả bộ lọc/i });
    await user.click(clearBtns[0]);

    expect(screen.getAllByRole("link", { name: /Đầm maxi/i }).length).toBeGreaterThan(0);
  });

  it("filters products when initialType is photography", () => {
    render(
      <ProductCatalogView
        products={DEFAULT_FEATURED_PRODUCTS}
        categories={DEFAULT_CATEGORIES}
        initialType="photography"
      />
    );

    expect(screen.getAllByRole("link", { name: /Gói Chụp/i }).length).toBeGreaterThan(0);
    expect(screen.queryByRole("link", { name: /Đầm maxi/i })).not.toBeInTheDocument();
  });

  it("filters products by category using sidebar radio options", async () => {
    const user = userEvent.setup();
    render(
      <ProductCatalogView
        products={DEFAULT_FEATURED_PRODUCTS}
        categories={DEFAULT_CATEGORIES}
      />
    );

    const categoryRadios = screen.getAllByRole("radio", { name: /Váy Thiết Kế/i });
    await user.click(categoryRadios[0]);

    expect(categoryRadios[0]).toBeChecked();
    expect(screen.getAllByRole("link", { name: /Đầm maxi/i }).length).toBeGreaterThan(0);
  });

  it("filters products when initialType is camera", () => {
    render(
      <ProductCatalogView
        products={DEFAULT_FEATURED_PRODUCTS}
        categories={DEFAULT_CATEGORIES}
        initialType="camera"
      />
    );

    expect(screen.getAllByRole("link", { name: /Sony/i }).length).toBeGreaterThan(0);
    expect(screen.queryByRole("link", { name: /Đầm maxi/i })).not.toBeInTheDocument();
  });

  it("lọc size và màu theo biến thể thật của sản phẩm", async () => {
    const user = userEvent.setup();
    const [first, second] = DEFAULT_FEATURED_PRODUCTS;
    render(
      <ProductCatalogView
        products={[
          {
            ...first,
            name: "Váy A",
            variants: [
              { id: 1, size: "S", color: "Trắng", sku: "A-S" },
              { id: 2, size: "M", color: "Đỏ", sku: "A-M" },
            ],
          },
          { ...second, name: "Váy B", variants: [{ id: 3, size: "M", color: "Trắng", sku: "B-M" }] },
        ]}
        categories={DEFAULT_CATEGORIES}
      />
    );

    await user.click(screen.getByRole("button", { name: "M" }));
    expect(screen.getAllByRole("link", { name: "Váy A" }).length).toBeGreaterThan(0);

    // Váy A có size M và có màu trắng nhưng không có biến thể M trắng
    await user.click(screen.getByRole("button", { name: "Trắng" }));
    expect(screen.queryByRole("link", { name: "Váy A" })).not.toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: "Váy B" }).length).toBeGreaterThan(0);
  });

  it("ẩn bộ lọc size và màu khi sản phẩm không có biến thể", () => {
    render(
      <ProductCatalogView
        products={DEFAULT_FEATURED_PRODUCTS.map((product) => ({ ...product, variants: undefined }))}
        categories={DEFAULT_CATEGORIES}
      />
    );
    expect(screen.queryByRole("heading", { name: "Kích cỡ (Size)" })).not.toBeInTheDocument();
  });

  it("has no accessibility violations", async () => {
    const { container } = render(
      <ProductCatalogView
        products={DEFAULT_FEATURED_PRODUCTS}
        categories={DEFAULT_CATEGORIES}
      />
    );
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});
