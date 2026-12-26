import { test, expect } from "@playwright/test";

test.describe("CRM Damage Assessment & Surcharges (PAY-003)", () => {
  test("Ghi nhận biên bản hư hại kèm ảnh đối chứng và kiểm tra tự động khấu trừ vào hoàn cọc", async ({
    page,
  }) => {
    // 1. Mock Auth
    await page.route("**/api/public/auth/refresh", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          success: true,
          data: { accessToken: "fake-jwt-token", expiresIn: 3600 },
        }),
      });
    });

    await page.route("**/api/admin/profile", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          success: true,
          data: {
            username: "admin",
            user: {
              id: 1,
              username: "admin",
              fullName: "Admin Chic",
              email: "admin@chickie.com",
              role: "ROLE_ADMIN",
              status: "ACTIVE",
            },
          },
        }),
      });
    });

    const damageList: any[] = [];
    let totalDamages = 0;

    // 2. Mock Bookings List API
    await page.route("**/api/admin/bookings*", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          success: true,
          data: {
            content: [
              {
                id: 105,
                bookingCode: "ORD-20261103-DMG01",
                customerName: "Vũ Thị Thảo",
                customerPhone: "0912345678",
                customerEmail: "thaovu@gmail.com",
                deliveryMethod: "PICKUP_STORE",
                deliveryAddress: null,
                rentalStartDate: "2026-11-01",
                rentalEndDate: "2026-11-03",
                durationDays: 2,
                status: "RETURNED",
                totalRentalPrice: 600000,
                totalDepositPrice: 1000000,
                totalAmount: 1600000,
                createdAt: "2026-11-01T08:00:00Z",
                items: [
                  {
                    id: 310,
                    productName: "Đầm Dạ Hội Ren Đỏ",
                    productItemCode: "DRES-RED-310",
                    variantSize: "M",
                    variantColor: "Đỏ Ruby",
                    rentalPrice: 600000,
                    depositPrice: 1000000,
                    rentalStartDate: "2026-11-01",
                    rentalEndDate: "2026-11-03",
                  },
                ],
                statusHistories: [
                  {
                    id: 1,
                    fromStatus: "DELIVERED",
                    toStatus: "RETURNED",
                    changedBy: "staff_chic",
                    note: "Đã nhận đồ trả về",
                    createdAt: "2026-11-03T16:00:00Z",
                  },
                ],
              },
            ],
            page: 0,
            size: 10,
            totalElements: 1,
            totalPages: 1,
            last: true,
          },
        }),
      });
    });

    // 3. Mock Payments Summary API
    await page.route("**/api/admin/payments/booking/105", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          success: true,
          data: {
            bookingId: 105,
            bookingCode: "ORD-20261103-DMG01",
            bookingStatus: "RETURNED",
            totalRentalPrice: 600000,
            paidRentalPrice: 600000,
            remainingRentalPrice: 0,
            isRentalPaidInFull: true,
            totalDepositPrice: 1000000,
            paidDepositPrice: 1000000,
            remainingDepositPrice: 0,
            isDepositPaidInFull: true,
            totalPaidAmount: 1600000,
            payments: [],
          },
        }),
      });
    });

    // 4. Mock Damages Summary API
    await page.route("**/api/admin/damages/summary/105", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          code: 200,
          message: "Thành công",
          data: {
            bookingId: 105,
            bookingCode: "ORD-20261103-DMG01",
            totalActiveDamages: totalDamages,
            totalDamagesCount: damageList.length,
            damages: damageList,
          },
        }),
      });
    });

    // 5. Mock Upload Image API
    await page.route("**/api/admin/uploads/images", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          code: 200,
          message: "Tải ảnh thành công",
          data: {
            url: "https://cdn.chickiestudio.com/evidence/stain_wine.jpg",
            filename: "stain_wine.jpg",
            size: 102400,
            contentType: "image/jpeg",
          },
        }),
      });
    });

    // 6. Mock Assess Damage API
    await page.route("**/api/admin/damages/assess", async (route) => {
      const postData = JSON.parse(route.request().postData() || "{}");
      const newDamage = {
        id: 12,
        damageCode: "DMG-20261103-0012",
        bookingId: postData.bookingId,
        bookingCode: "ORD-20261103-DMG01",
        bookingItemId: postData.bookingItemId,
        productName: "Đầm Dạ Hội Ren Đỏ",
        itemCode: "DRES-RED-310",
        damageType: postData.damageType,
        feeAmount: postData.feeAmount,
        description: postData.description,
        evidenceImageUrl: postData.evidenceImageUrl,
        status: "ACTIVE",
        createdBy: "admin",
        createdAt: new Date().toISOString(),
      };
      damageList.push(newDamage);
      totalDamages += postData.feeAmount;

      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          code: 200,
          message: "Ghi nhận biên bản hư hại thành công",
          data: newDamage,
        }),
      });
    });

    // 7. Mock Deposit Balance API (với totalDamages)
    await page.route("**/api/admin/payments/deposit-balance/105", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          code: 200,
          message: "Thành công",
          data: {
            bookingId: 105,
            bookingCode: "ORD-20261103-DMG01",
            bookingStatus: "RETURNED",
            totalDepositCollected: 1000000,
            totalPreviousRefunded: 0,
            netAvailableRefund: 1000000,
            totalDamages: totalDamages,
            suggestedRefundAmount: Math.max(0, 1000000 - totalDamages),
            customerName: "Vũ Thị Thảo",
            customerPhone: "0912345678",
            customerEmail: "thaovu@gmail.com",
          },
        }),
      });
    });

    // 8. Mock Refund API
    await page.route("**/api/admin/payments/refund", async (route) => {
      const refundData = JSON.parse(route.request().postData() || "{}");
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          code: 200,
          message: "Hoàn cọc thành công",
          data: {
            paymentId: 901,
            paymentCode: "PAY-20261103-REF01",
            bookingId: 105,
            bookingCode: "ORD-20261103-DMG01",
            transactionType: "REFUND",
            paymentMethod: refundData.paymentMethod,
            amount: refundData.refundAmount,
            status: "SUCCESS",
            bookingStatus: "COMPLETED",
            refundedAt: new Date().toISOString(),
          },
        }),
      });
    });

    // Inject Session Admin
    await page.addInitScript(() => {
      localStorage.setItem("chickie_crm_token", "fake-test-jwt-token");
      localStorage.setItem(
        "chickie_crm_user",
        JSON.stringify({
          id: 1,
          username: "admin",
          fullName: "Admin Chic",
          email: "admin@chickie.com",
          role: "ROLE_ADMIN",
        })
      );
    });

    // Mở trang Quản lý đơn hàng
    await page.goto("/orders");
    const bookingCodeBtn = page.getByRole("button", { name: "ORD-20261103-DMG01", exact: true });
    await expect(bookingCodeBtn).toBeVisible();
    await bookingCodeBtn.click();

    // Modal chi tiết đơn mở lên, kiểm tra phần Biên Bản Phụ Phí & Hư Hỏng
    await expect(page.getByText("Biên Bản Phụ Phí & Hư Hỏng")).toBeVisible();
    await expect(page.getByText(/Chưa có biên bản hư hại hoặc phụ phí nào/i)).toBeVisible();

    // Bấm nút + Ghi nhận phụ phí / Hư hại
    const addDamageBtn = page.getByRole("button", { name: /Ghi nhận phụ phí \/ Hư hại/i }).first();
    await expect(addDamageBtn).toBeVisible();
    await addDamageBtn.click();

    // Modal Ghi nhận phụ phí hiển thị
    await expect(page.getByText(/Ghi nhận phụ phí \/ Hư hại - ORD-20261103-DMG01/i)).toBeVisible();

    // Điền số tiền đền bù: 150.000 đ
    const feeInput = page.getByLabel("Số tiền phụ phí / Bồi thường");
    await feeInput.fill("150.000");

    // Upload file ảnh đối chứng
    const fileChooserPromise = page.waitForEvent("filechooser");
    await page.getByText("Tải ảnh chụp hiện trạng đối chứng").click();
    const fileChooser = await fileChooserPromise;
    await fileChooser.setFiles({
      name: "stain_wine.jpg",
      mimeType: "image/jpeg",
      buffer: Buffer.from("fake-evidence-content"),
    });

    // Chờ ảnh thumbnail hiển thị
    await expect(page.getByAltText("Evidence")).toBeVisible();

    // Nhập mô tả
    const descInput = page.getByPlaceholder(/Mô tả chi tiết tình trạng rách, ố bẩn/i);
    await descInput.fill("Vết ố rượu vang lớn ở tà váy trước");

    // Bấm Ghi nhận phụ phí
    const confirmAddBtn = page.getByRole("button", { name: "Ghi nhận phụ phí / Hư hại" }).last();
    await confirmAddBtn.click();

    // Modal đóng lại, bảng phụ phí cập nhật biên bản mới
    await expect(page.getByText("DMG-20261103-0012")).toBeVisible();
    await expect(page.getByText("150.000 ₫").first()).toBeVisible();
    await expect(page.getByText("Đang hiệu lực")).toBeVisible();

    // Tiếp theo: Kiểm tra màn hình Hoàn cọc tự động nạp khoản khấu trừ 150.000 đ
    const refundBtn = page.getByRole("button", { name: /Hoàn trả tiền cọc/i }).first();
    await expect(refundBtn).toBeVisible();
    await refundBtn.click();

    // Modal Hoàn cọc hiển thị
    await expect(page.getByText(/Hoàn Trả Tiền Cọc - ORD-20261103-DMG01/i)).toBeVisible();

    // Khấu trừ đã tự điền 150.000 đ, số tiền thực hoàn tự động giảm còn 850.000 đ
    await expect(page.getByLabel("Khấu trừ phụ phí (nếu có)")).toHaveValue("150.000");
    await expect(page.getByLabel("Số tiền thực hoàn cho khách")).toHaveValue("850.000");
    await expect(page.getByPlaceholder(/VD: Giặt tẩy vết bẩn cà phê/i)).toHaveValue(
      "Khấu trừ hư hại / phụ phí trễ hạn"
    );

    // Xác nhận hoàn cọc
    const confirmRefundBtn = page.getByRole("button", { name: /Xác nhận hoàn cọc & Đóng đơn/i });
    await confirmRefundBtn.click();

    // Modal hoàn cọc đóng lại thành công
    await expect(page.getByText(/Hoàn Trả Tiền Cọc - ORD-20261103-DMG01/i)).not.toBeVisible();
  });

  test("Tính toán tự động và áp dụng mức phạt trả trễ hạn đề xuất (LATE_RETURN)", async ({ page }) => {
    // Mock Auth
    await page.route("**/api/public/auth/refresh", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          success: true,
          data: { accessToken: "fake-jwt-token", expiresIn: 3600 },
        }),
      });
    });

    await page.route("**/api/admin/profile", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          success: true,
          data: {
            username: "admin",
            user: {
              id: 1,
              username: "admin",
              fullName: "Admin Chic",
              email: "admin@chickie.com",
              role: "ROLE_ADMIN",
              status: "ACTIVE",
            },
          },
        }),
      });
    });

    // Mock Booking
    await page.route("**/api/admin/bookings*", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          success: true,
          data: {
            content: [
              {
                id: 106,
                bookingCode: "ORD-20261103-LATE01",
                customerName: "Trần Minh Quân",
                customerPhone: "0987654321",
                customerEmail: "quan@gmail.com",
                deliveryMethod: "PICKUP_STORE",
                deliveryAddress: null,
                rentalStartDate: "2026-11-01",
                rentalEndDate: "2026-11-03",
                durationDays: 2,
                status: "RETURNED",
                totalRentalPrice: 600000,
                totalDepositPrice: 1000000,
                totalAmount: 1600000,
                createdAt: "2026-11-01T08:00:00Z",
                items: [
                  {
                    id: 311,
                    productName: "Vest Nam Cao Cấp",
                    productItemCode: "SUIT-01",
                    variantSize: "L",
                    variantColor: "Đen",
                    rentalPrice: 600000,
                    depositPrice: 1000000,
                    rentalStartDate: "2026-11-01",
                    rentalEndDate: "2026-11-03",
                  },
                ],
              },
            ],
            page: 0,
            size: 10,
            totalElements: 1,
            totalPages: 1,
            last: true,
          },
        }),
      });
    });

    await page.route("**/api/admin/payments/booking/106", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          success: true,
          data: {
            bookingId: 106,
            bookingCode: "ORD-20261103-LATE01",
            bookingStatus: "RETURNED",
            totalRentalPrice: 600000,
            paidRentalPrice: 600000,
            remainingRentalPrice: 0,
            isRentalPaidInFull: true,
            totalDepositPrice: 1000000,
            paidDepositPrice: 1000000,
            remainingDepositPrice: 0,
            isDepositPaidInFull: true,
            totalPaidAmount: 1600000,
            payments: [],
          },
        }),
      });
    });

    await page.route("**/api/admin/damages/summary/106", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          code: 200,
          message: "Thành công",
          data: {
            bookingId: 106,
            bookingCode: "ORD-20261103-LATE01",
            totalActiveDamages: 0,
            totalDamagesCount: 0,
            damages: [],
          },
        }),
      });
    });

    // Mock Calculate Late Fee API (BR-01)
    await page.route("**/api/admin/damages/calculate-late-fee/106", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          code: 200,
          message: "Thành công",
          data: {
            bookingId: 106,
            bookingCode: "ORD-20261103-LATE01",
            rentalStartDate: "2026-11-01",
            rentalEndDate: "2026-11-03",
            actualReturnTime: "2026-11-05T14:30:00",
            daysLate: 2,
            dailyRentalRate: 300000,
            suggestedLateFee: 300000,
            eligibleForGracePeriod: false,
            explanation: "Khách trả trễ 2 ngày (hạn trả: 03/11/2026). Phí trễ hạn = 2 ngày x (300.000 đ x 50%) = 300.000 đ",
          },
        }),
      });
    });

    await page.addInitScript(() => {
      localStorage.setItem("chickie_crm_token", "fake-test-jwt-token");
      localStorage.setItem(
        "chickie_crm_user",
        JSON.stringify({
          id: 1,
          username: "admin",
          fullName: "Admin Chic",
          email: "admin@chickie.com",
          role: "ROLE_ADMIN",
        })
      );
    });

    await page.goto("/orders");
    const bookingCodeBtn = page.getByRole("button", { name: "ORD-20261103-LATE01", exact: true });
    await bookingCodeBtn.click();

    // Mở popup phụ phí
    const addDamageBtn = page.getByRole("button", { name: /Ghi nhận phụ phí \/ Hư hại/i }).first();
    await addDamageBtn.click();

    // Chọn loại vi phạm là Trả đồ trễ hạn
    const damageTypeSelect = page.locator("#damage-type-select");
    await damageTypeSelect.selectOption("LATE_RETURN");

    // Xác minh khung đề xuất phí phạt trễ xuất hiện
    await expect(page.getByText("Đề xuất phạt trả trễ")).toBeVisible();
    await expect(page.getByText(/Khách trả trễ 2 ngày/i)).toBeVisible();

    // Bấm nút Áp dụng mức phạt gợi ý (300.000 ₫)
    const applyBtn = page.getByRole("button", { name: /Áp dụng mức phạt gợi ý/i });
    await expect(applyBtn).toBeVisible();
    await applyBtn.click();

    // Số tiền và mô tả được điền tự động
    await expect(page.getByLabel("Số tiền phụ phí / Bồi thường")).toHaveValue("300.000");
    await expect(page.getByPlaceholder(/Mô tả chi tiết tình trạng rách, ố bẩn/i)).toHaveValue(
      /Khách trả trễ 2 ngày/i
    );
  });

  test("Admin hủy biên bản phụ phí do lập nhầm (VoidDamageModal)", async ({ page }) => {
    await page.route("**/api/public/auth/refresh", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          success: true,
          data: { accessToken: "fake-jwt-token", expiresIn: 3600 },
        }),
      });
    });

    await page.route("**/api/admin/profile", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          success: true,
          data: {
            username: "admin",
            user: {
              id: 1,
              username: "admin",
              fullName: "Admin Chic",
              email: "admin@chickie.com",
              role: "ROLE_ADMIN",
              status: "ACTIVE",
            },
          },
        }),
      });
    });

    let currentDamageStatus = "ACTIVE";
    let voidReasonText = "";

    await page.route("**/api/admin/bookings*", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          success: true,
          data: {
            content: [
              {
                id: 107,
                bookingCode: "ORD-20261103-VOID01",
                customerName: "Đỗ Mai Trang",
                customerPhone: "0977889900",
                customerEmail: "trang@gmail.com",
                deliveryMethod: "PICKUP_STORE",
                deliveryAddress: null,
                rentalStartDate: "2026-11-01",
                rentalEndDate: "2026-11-03",
                durationDays: 2,
                status: "RETURNED",
                totalRentalPrice: 500000,
                totalDepositPrice: 1000000,
                totalAmount: 1500000,
                createdAt: "2026-11-01T08:00:00Z",
                items: [],
              },
            ],
            page: 0,
            size: 10,
            totalElements: 1,
            totalPages: 1,
            last: true,
          },
        }),
      });
    });

    await page.route("**/api/admin/payments/booking/107", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          success: true,
          data: {
            bookingId: 107,
            bookingCode: "ORD-20261103-VOID01",
            bookingStatus: "RETURNED",
            totalRentalPrice: 500000,
            paidRentalPrice: 500000,
            remainingRentalPrice: 0,
            isRentalPaidInFull: true,
            totalDepositPrice: 1000000,
            paidDepositPrice: 1000000,
            remainingDepositPrice: 0,
            isDepositPaidInFull: true,
            totalPaidAmount: 1500000,
            payments: [],
          },
        }),
      });
    });

    await page.route("**/api/admin/damages/summary/107", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          code: 200,
          message: "Thành công",
          data: {
            bookingId: 107,
            bookingCode: "ORD-20261103-VOID01",
            totalActiveDamages: currentDamageStatus === "ACTIVE" ? 100000 : 0,
            totalDamagesCount: 1,
            damages: [
              {
                id: 45,
                damageCode: "DMG-20261103-0045",
                bookingId: 107,
                bookingCode: "ORD-20261103-VOID01",
                productName: "Chung cho toàn đơn hàng",
                damageType: "LOST_ACCESSORY",
                feeAmount: 100000,
                status: currentDamageStatus,
                voidReason: voidReasonText || undefined,
                createdBy: "staff_chic",
                createdAt: "2026-11-03T10:00:00Z",
              },
            ],
          },
        }),
      });
    });

    // Mock Void API
    await page.route("**/api/admin/damages/45/void", async (route) => {
      const body = JSON.parse(route.request().postData() || "{}");
      currentDamageStatus = "VOID";
      voidReasonText = body.reason;

      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          code: 200,
          message: "Hủy biên bản thành công",
          data: {
            id: 45,
            damageCode: "DMG-20261103-0045",
            status: "VOID",
            voidReason: body.reason,
            voidedBy: "admin",
            voidedAt: new Date().toISOString(),
          },
        }),
      });
    });

    await page.addInitScript(() => {
      localStorage.setItem("chickie_crm_token", "fake-test-jwt-token");
      localStorage.setItem(
        "chickie_crm_user",
        JSON.stringify({
          id: 1,
          username: "admin",
          fullName: "Admin Chic",
          email: "admin@chickie.com",
          role: "ROLE_ADMIN",
        })
      );
    });

    await page.goto("/orders");
    const bookingCodeBtn = page.getByRole("button", { name: "ORD-20261103-VOID01", exact: true });
    await bookingCodeBtn.click();

    // Kiểm tra biên bản đang ACTIVE
    await expect(page.getByText("DMG-20261103-0045")).toBeVisible();
    await expect(page.getByText("Đang hiệu lực")).toBeVisible();

    // Bấm nút Hủy biên bản (thùng rác)
    const voidBtn = page.getByRole("button", { name: "void-damage-DMG-20261103-0045" });
    await expect(voidBtn).toBeVisible();
    await voidBtn.click();

    // Modal Hủy biên bản hiển thị
    await expect(page.getByText("DMG-20261103-0045").last()).toBeVisible();

    // Nhập lý do hủy
    const reasonInput = page.getByPlaceholder(/Nhập tối thiểu 5 ký tự lý do hủy/i);
    await reasonInput.fill("Khách hàng đã tìm thấy phụ kiện và mang trả lại");

    // Bấm xác nhận Hủy biên bản
    const confirmVoidBtn = page.getByRole("button", { name: "Hủy biên bản" }).last();
    await confirmVoidBtn.click();

    // Trạng thái cập nhật sang Đã hủy
    await expect(page.getByText("Đã hủy")).toBeVisible();
  });
});
