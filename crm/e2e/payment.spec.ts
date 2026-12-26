import { test, expect } from "@playwright/test";

test.describe("CRM Payment & Deposit Collection (PAY-001)", () => {
  test("ghi nhận tiền cọc bằng Chuyển khoản và kiểm tra cập nhật trạng thái", async ({ page }) => {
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
              role: "ROLE_ADMIN",
              status: "ACTIVE",
            },
          },
        }),
      });
    });

    let currentBookingStatus = "PENDING";
    let isDepositPaid = false;
    let paymentList: any[] = [];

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
                id: 101,
                bookingCode: "ORD-20261101-PAY01",
                customerName: "Nguyễn Thu Thủy",
                customerPhone: "0901234567",
                customerEmail: "thuthuy@gmail.com",
                deliveryMethod: "PICKUP_STORE",
                deliveryAddress: null,
                rentalStartDate: "2026-11-05",
                rentalEndDate: "2026-11-07",
                durationDays: 2,
                status: currentBookingStatus,
                totalRentalPrice: 600000,
                totalDepositPrice: 1000000,
                totalAmount: 1600000,
                createdAt: "2026-11-01T08:00:00Z",
                items: [
                  {
                    id: 1,
                    productName: "Đầm Dạ Hội Ánh Sao",
                    productItemCode: "DRES-STAR-01",
                    variantSize: "S",
                    variantColor: "Xanh Navy",
                    rentalPrice: 600000,
                    depositPrice: 1000000,
                    rentalStartDate: "2026-11-05",
                    rentalEndDate: "2026-11-07",
                  },
                ],
                statusHistories: [
                  {
                    id: 1,
                    fromStatus: null,
                    toStatus: "PENDING",
                    changedBy: "Khách hàng",
                    note: "Đặt trực tuyến",
                    createdAt: "2026-11-01T08:00:00Z",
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

    // 3. Mock Payment Summary API
    await page.route("**/api/admin/payments/booking/101", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          success: true,
          data: {
            bookingId: 101,
            bookingCode: "ORD-20261101-PAY01",
            bookingStatus: currentBookingStatus,
            totalDepositPrice: 1000000,
            paidDepositPrice: isDepositPaid ? 1000000 : 0,
            remainingDepositPrice: isDepositPaid ? 0 : 1000000,
            isDepositPaidInFull: isDepositPaid,
            totalRentalPrice: 600000,
            paidRentalPrice: 0,
            remainingRentalPrice: 600000,
            isRentalPaidInFull: false,
            totalPaidAmount: isDepositPaid ? 1000000 : 0,
            payments: paymentList,
          },
        }),
      });
    });

    // 4. Mock Collect Payment API
    await page.route("**/api/admin/payments/collect", async (route) => {
      const newPayment = {
        id: 501,
        paymentCode: "PAY-20261101-0001",
        bookingId: 101,
        bookingCode: "ORD-20261101-PAY01",
        transactionType: "DEPOSIT",
        paymentMethod: "BANK_TRANSFER",
        amount: 1000000,
        status: "SUCCESS",
        bankTransactionId: "FT2630018902",
        note: "Khách cọc VietQR",
        createdBy: "admin",
        createdAt: "2026-11-01T09:00:00Z",
      };
      isDepositPaid = true;
      currentBookingStatus = "DEPOSITED";
      paymentList = [newPayment];

      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          success: true,
          data: newPayment,
        }),
      });
    });

    // Inject session
    await page.addInitScript(() => {
      localStorage.setItem("chickie_crm_token", "fake-test-jwt-token");
      localStorage.setItem(
        "chickie_crm_user",
        JSON.stringify({
          id: 1,
          username: "admin",
          fullName: "Admin Chic",
          role: "ROLE_ADMIN",
        })
      );
    });

    // Đến trang Orders
    await page.goto("/orders");
    await expect(page.locator("h1")).toContainText(/Đơn thuê|Orders/i);

    // Mở chi tiết đơn hàng
    const bookingCodeBtn = page.getByRole("button", { name: "ORD-20261101-PAY01", exact: true });
    await expect(bookingCodeBtn).toBeVisible();
    await bookingCodeBtn.click();

    // Xác minh Modal chi tiết hiển thị
    await expect(page.locator("#crm-modal-title").getByText("ORD-20261101-PAY01")).toBeVisible();
    await expect(page.getByText(/Thanh Toán & Cọc/i)).toBeVisible();

    // Nhấn "Thu tiền cọc"
    const collectDepositBtn = page.getByRole("button", { name: /Thu tiền cọc/i });
    await expect(collectDepositBtn).toBeVisible();
    await collectDepositBtn.click();

    // Modal Thu tiền hiển thị
    await expect(page.getByText(/Ghi nhận thanh toán - ORD-20261101-PAY01/i)).toBeVisible();

    // Chọn phương thức Chuyển khoản
    const bankTransferRadio = page.getByLabel(/Chuyển khoản \(VietQR\)/i);
    await bankTransferRadio.click();

    // Nhập mã giao dịch ngân hàng
    const bankTxInput = page.getByPlaceholder(/FT2630018902/i);
    await expect(bankTxInput).toBeVisible();
    await bankTxInput.fill("FT2630018902");

    // Nhấn Xác nhận thu tiền
    const confirmBtn = page.getByRole("button", { name: "Xác nhận", exact: true });
    await confirmBtn.click();

    // Kiểm tra trạng thái cọc sau khi thu thành công
    await expect(page.getByText("Đã thu đủ 100%")).toBeVisible();
    await expect(page.getByText("PAY-20261101-0001")).toBeVisible();
    await expect(page.getByText(/Chuyển khoản \(VietQR\)/i)).toBeVisible();
  });

  test("Admin hủy phiếu thu (Void Payment) và kiểm tra cập nhật lại trạng thái", async ({ page }) => {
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
              role: "ROLE_ADMIN",
              status: "ACTIVE",
            },
          },
        }),
      });
    });

    let currentBookingStatus = "DEPOSITED";
    let isVoided = false;

    const existingPayment = {
      id: 501,
      paymentCode: "PAY-20261101-0001",
      bookingId: 101,
      bookingCode: "ORD-20261101-PAY01",
      transactionType: "DEPOSIT",
      paymentMethod: "CASH",
      amount: 1000000,
      status: "SUCCESS",
      createdBy: "admin",
      createdAt: "2026-11-01T09:00:00Z",
    };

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
                id: 101,
                bookingCode: "ORD-20261101-PAY01",
                customerName: "Nguyễn Thu Thủy",
                customerPhone: "0901234567",
                deliveryMethod: "PICKUP_STORE",
                status: currentBookingStatus,
                totalRentalPrice: 600000,
                totalDepositPrice: 1000000,
                totalAmount: 1600000,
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

    // 3. Mock Payment Summary API
    await page.route("**/api/admin/payments/booking/101", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          success: true,
          data: {
            bookingId: 101,
            bookingCode: "ORD-20261101-PAY01",
            bookingStatus: currentBookingStatus,
            totalDepositPrice: 1000000,
            paidDepositPrice: isVoided ? 0 : 1000000,
            remainingDepositPrice: isVoided ? 1000000 : 0,
            isDepositPaidInFull: !isVoided,
            totalRentalPrice: 600000,
            paidRentalPrice: 0,
            remainingRentalPrice: 600000,
            isRentalPaidInFull: false,
            totalPaidAmount: isVoided ? 0 : 1000000,
            payments: [
              {
                ...existingPayment,
                status: isVoided ? "VOID" : "SUCCESS",
                voidReason: isVoided ? "Khách nhập nhầm giao dịch" : null,
                voidedBy: isVoided ? "admin" : null,
                voidedAt: isVoided ? "2026-11-01T10:00:00Z" : null,
              },
            ],
          },
        }),
      });
    });

    // 4. Mock Void API
    await page.route("**/api/admin/payments/501/void", async (route) => {
      isVoided = true;
      currentBookingStatus = "CONFIRMED";
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          success: true,
          data: {
            ...existingPayment,
            status: "VOID",
            voidReason: "Khách nhập nhầm giao dịch",
            voidedBy: "admin",
            voidedAt: "2026-11-01T10:00:00Z",
          },
        }),
      });
    });

    // Inject session
    await page.addInitScript(() => {
      localStorage.setItem("chickie_crm_token", "fake-test-jwt-token");
      localStorage.setItem(
        "chickie_crm_user",
        JSON.stringify({
          id: 1,
          username: "admin",
          fullName: "Admin Chic",
          role: "ROLE_ADMIN",
        })
      );
    });

    await page.goto("/orders");
    const bookingCodeBtn = page.getByRole("button", { name: "ORD-20261101-PAY01", exact: true });
    await bookingCodeBtn.click();

    // Nút Hủy phiếu xuất hiện đối với Admin
    const voidBtn = page.getByRole("button", { name: /Hủy phiếu/i });
    await expect(voidBtn).toBeVisible();
    await voidBtn.click();

    // Modal Hủy phiếu hiển thị
    await expect(page.getByRole("heading", { name: /Hủy Phiếu Thu/i })).toBeVisible();

    // Nhập lý do < 5 ký tự nút Hủy phiếu bị disable
    const reasonTextarea = page.getByPlaceholder(/tối thiểu 5 ký tự/i);
    await reasonTextarea.fill("sai");
    const voidModal = page.locator(".crm-modal").filter({ hasText: "Hủy Phiếu Thu" });
    const submitVoidBtn = voidModal.getByRole("button", { name: "Hủy phiếu" });
    await expect(submitVoidBtn).toBeDisabled();

    // Nhập lý do >= 5 ký tự và bấm Hủy phiếu
    await reasonTextarea.fill("Khách nhập nhầm giao dịch");
    await expect(submitVoidBtn).not.toBeDisabled();
    await submitVoidBtn.click();

    // Sau khi hủy: Badge trạng thái phiếu đổi sang Đã hủy
    await expect(page.getByRole("dialog").getByText("Đã hủy")).toBeVisible();
  });

  test("Nhân viên lễ tân ROLE_STAFF không nhìn thấy nút hủy phiếu thu", async ({ page }) => {
    // Mock Auth ROLE_STAFF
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
            username: "staff",
            user: {
              id: 2,
              username: "staff",
              fullName: "Staff Chic",
              role: "ROLE_STAFF",
              status: "ACTIVE",
            },
          },
        }),
      });
    });

    await page.route("**/api/admin/bookings*", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          success: true,
          data: {
            content: [
              {
                id: 101,
                bookingCode: "ORD-20261101-PAY01",
                customerName: "Nguyễn Thu Thủy",
                customerPhone: "0901234567",
                deliveryMethod: "PICKUP_STORE",
                status: "DEPOSITED",
                totalRentalPrice: 600000,
                totalDepositPrice: 1000000,
                totalAmount: 1600000,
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

    await page.route("**/api/admin/payments/booking/101", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          success: true,
          data: {
            bookingId: 101,
            bookingCode: "ORD-20261101-PAY01",
            bookingStatus: "DEPOSITED",
            totalDepositPrice: 1000000,
            paidDepositPrice: 1000000,
            remainingDepositPrice: 0,
            isDepositPaidInFull: true,
            totalRentalPrice: 600000,
            paidRentalPrice: 0,
            remainingRentalPrice: 600000,
            isRentalPaidInFull: false,
            totalPaidAmount: 1000000,
            payments: [
              {
                id: 501,
                paymentCode: "PAY-20261101-0001",
                bookingId: 101,
                bookingCode: "ORD-20261101-PAY01",
                transactionType: "DEPOSIT",
                paymentMethod: "CASH",
                amount: 1000000,
                status: "SUCCESS",
                createdBy: "staff",
                createdAt: "2026-11-01T09:00:00Z",
              },
            ],
          },
        }),
      });
    });

    // Inject session ROLE_STAFF
    await page.addInitScript(() => {
      localStorage.setItem("chickie_crm_token", "fake-test-jwt-token");
      localStorage.setItem(
        "chickie_crm_user",
        JSON.stringify({
          id: 2,
          username: "staff",
          fullName: "Staff Chic",
          role: "ROLE_STAFF",
        })
      );
    });

    await page.goto("/orders");
    const bookingCodeBtn = page.getByRole("button", { name: "ORD-20261101-PAY01", exact: true });
    await bookingCodeBtn.click();

    // Xác minh chi tiết đơn hàng hiển thị
    await expect(page.getByText("PAY-20261101-0001")).toBeVisible();

    // Nút Hủy phiếu KHÔNG hiển thị cho ROLE_STAFF
    await expect(page.getByRole("button", { name: /Hủy phiếu/i })).not.toBeVisible();
  });

  test("hoàn trả tiền cọc cho đơn hàng RETURNED và khép đơn COMPLETED (PAY-002)", async ({ page }) => {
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
            username: "staff",
            user: {
              id: 2,
              username: "staff",
              fullName: "Staff Chic",
              role: "ROLE_STAFF",
              status: "ACTIVE",
            },
          },
        }),
      });
    });

    let bookingStatus = "RETURNED";
    const paymentList: any[] = [
      {
        id: 501,
        paymentCode: "PAY-20261101-0001",
        bookingId: 101,
        bookingCode: "ORD-20261101-PAY01",
        transactionType: "DEPOSIT",
        paymentMethod: "CASH",
        amount: 1000000,
        status: "SUCCESS",
        createdBy: "staff",
        createdAt: "2026-11-01T09:00:00Z",
      },
      {
        id: 502,
        paymentCode: "PAY-20261101-0002",
        bookingId: 101,
        bookingCode: "ORD-20261101-PAY01",
        transactionType: "RENTAL_FEE",
        paymentMethod: "CASH",
        amount: 600000,
        status: "SUCCESS",
        createdBy: "staff",
        createdAt: "2026-11-01T09:30:00Z",
      },
    ];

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
                id: 101,
                bookingCode: "ORD-20261101-PAY01",
                customerName: "Nguyễn Thu Thủy",
                customerPhone: "0901234567",
                customerEmail: "thuthuy@gmail.com",
                deliveryMethod: "PICKUP_STORE",
                deliveryAddress: null,
                rentalStartDate: "2026-11-01",
                rentalEndDate: "2026-11-03",
                durationDays: 2,
                status: bookingStatus,
                totalRentalPrice: 600000,
                totalDepositPrice: 1000000,
                totalAmount: 1600000,
                createdAt: "2026-11-01T08:00:00Z",
                items: [
                  {
                    id: 1,
                    productName: "Đầm Dạ Hội Ánh Sao",
                    productItemCode: "DRES-STAR-01",
                    variantSize: "S",
                    variantColor: "Xanh Navy",
                    rentalPrice: 600000,
                    depositPrice: 1000000,
                  },
                ],
                statusHistories: [
                  {
                    id: 1,
                    fromStatus: "DELIVERED",
                    toStatus: "RETURNED",
                    changedBy: "staff",
                    note: "Đã nhận lại váy",
                    createdAt: "2026-11-01T15:00:00Z",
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

    // 3. Mock Payment Summary API
    await page.route("**/api/admin/payments/booking/101", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          success: true,
          data: {
            bookingId: 101,
            bookingCode: "ORD-20261101-PAY01",
            bookingStatus: bookingStatus,
            totalDepositPrice: 1000000,
            paidDepositPrice: 1000000,
            remainingDepositPrice: 0,
            isDepositPaidInFull: true,
            totalRentalPrice: 600000,
            paidRentalPrice: 600000,
            remainingRentalPrice: 0,
            isRentalPaidInFull: true,
            totalPaidAmount: 1600000,
            payments: paymentList,
          },
        }),
      });
    });

    // 4. Mock Deposit Balance API (PAY-002)
    await page.route("**/api/admin/payments/deposit-balance/101", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          success: true,
          data: {
            bookingId: 101,
            bookingCode: "ORD-20261101-PAY01",
            bookingStatus: bookingStatus,
            totalDepositCollected: 1000000,
            totalPreviousRefunded: 0,
            netAvailableRefund: 1000000,
            customerName: "Nguyễn Thu Thủy",
            customerPhone: "0901234567",
            customerEmail: "thuthuy@gmail.com",
          },
        }),
      });
    });

    // 5. Mock Refund Payment API (PAY-002)
    await page.route("**/api/admin/payments/refund", async (route) => {
      const refundPayment = {
        id: 503,
        paymentCode: "PAY-20261101-REF01",
        bookingId: 101,
        bookingCode: "ORD-20261101-PAY01",
        transactionType: "REFUND",
        paymentMethod: "BANK_TRANSFER",
        amount: 850000,
        status: "SUCCESS",
        bookingStatus: "COMPLETED",
        refundedAt: "2026-11-01T16:00:00Z",
      };
      bookingStatus = "COMPLETED";
      paymentList.push({
        id: 503,
        paymentCode: "PAY-20261101-REF01",
        bookingId: 101,
        bookingCode: "ORD-20261101-PAY01",
        transactionType: "REFUND",
        paymentMethod: "BANK_TRANSFER",
        amount: 850000,
        status: "SUCCESS",
        createdBy: "staff",
        createdAt: "2026-11-01T16:00:00Z",
      });

      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          success: true,
          data: refundPayment,
        }),
      });
    });

    // Inject session ROLE_STAFF
    await page.addInitScript(() => {
      localStorage.setItem("chickie_crm_token", "fake-test-jwt-token");
      localStorage.setItem(
        "chickie_crm_user",
        JSON.stringify({
          id: 2,
          username: "staff",
          fullName: "Staff Chic",
          role: "ROLE_STAFF",
        })
      );
    });

    // Đến trang Orders
    await page.goto("/orders");
    const bookingCodeBtn = page.getByRole("button", { name: "ORD-20261101-PAY01", exact: true });
    await bookingCodeBtn.click();

    // Xác minh nút "Hoàn trả tiền cọc" hiển thị
    const refundBtn = page.getByRole("button", { name: /Hoàn trả tiền cọc/i }).first();
    await expect(refundBtn).toBeVisible();
    await refundBtn.click();

    // Modal Hoàn cọc hiển thị
    await expect(page.getByText(/Hoàn Trả Tiền Cọc - ORD-20261101-PAY01/i)).toBeVisible();
    await expect(page.getByText("Nguyễn Thu Thủy (0901234567)")).toBeVisible();

    // Chọn Chuyển khoản (VietQR)
    const bankRadio = page.getByRole("radio", { name: /Chuyển khoản/i });
    await bankRadio.click();

    // Điền thông tin ngân hàng
    const bankNameInput = page.getByPlaceholder(/VD: Vietcombank, Techcombank, MBBank.../i);
    await bankNameInput.fill("Techcombank");

    const accNumberInput = page.getByPlaceholder(/Nhập số tài khoản ngân hàng của khách.../i);
    await accNumberInput.fill("1903456789012");

    // Bấm Xác nhận hoàn cọc & Đóng đơn
    const confirmBtn = page.getByRole("button", { name: /Xác nhận hoàn cọc & Đóng đơn/i });
    await expect(confirmBtn).toBeVisible();
    await confirmBtn.click();

    // Modal Hoàn cọc tự đóng lại
    await expect(page.getByText(/Hoàn Trả Tiền Cọc - ORD-20261101-PAY01/i)).not.toBeVisible();
  });
});
