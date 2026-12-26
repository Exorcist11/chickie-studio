import { fireEvent, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { mockApi } from "../../../test/mockApi";
import { renderPage } from "../../../test/renderPage";
import { BookingResponse } from "../../../types/booking";
import { BookingHighlights } from "./BookingHighlights";
import { BulkBookingModal } from "./BulkBookingModal";
import { ChangeVariantModal } from "./ChangeVariantModal";
import { EmailHistorySection } from "./EmailHistorySection";
import { HandoverSection } from "./HandoverSection";

const saveFile = vi.hoisted(() => vi.fn());
vi.mock("../../../utils/saveFile", () => ({ saveFile }));
vi.mock("../../../components/common/SignaturePad", () => ({
  SignaturePad: ({ onChange }: { onChange: (value: string) => void }) => (
    <button type="button" onClick={() => onChange("data:image/png;base64,AA==")}>
      ký
    </button>
  ),
}));

const PATH = "/api/admin/bookings/5";
const booking = {
  id: 5,
  bookingCode: "CK-005",
  customerName: "Thư",
  customerPhone: "0901234567",
  customerEmail: "thu@example.com",
  deliveryMethod: "PICKUP_STORE",
  status: "DEPOSITED",
  items: [{ id: 1, productId: 3, variantId: 30, productName: "Váy lụa", variantSize: "S", memberName: "An" }],
} as unknown as BookingResponse;

describe("BookingHighlights", () => {
  it("warns about blacklisted customers and revokes a student discount", async () => {
    const api = mockApi({ [`POST ${PATH}/revoke-student-discount`]: booking });
    renderPage(
      <BookingHighlights booking={{ ...booking, isBlacklisted: true, blacklistReason: "Mất đồ", isStudentDiscount: true, discountAmount: 20000 }} />
    );
    expect(screen.getByRole("alert")).toHaveTextContent("Mất đồ");
    fireEvent.click(screen.getByRole("button", { name: "Hủy ưu đãi HSSV" }));
    fireEvent.click(screen.getByRole("button", { name: "Xác nhận" }));
    await waitFor(() => expect(api.lastCall("POST", `${PATH}/revoke-student-discount`)).toBeDefined());
  });

  it("downloads the packing list of a group order and shows why a QR code is missing", async () => {
    mockApi({
      [`GET ${PATH}/packing-list`]: () => new Response("xlsx"),
      [`GET ${PATH}/vietqr`]: () => new Response(JSON.stringify({ message: "Chưa cấu hình tài khoản" }), { status: 404 }),
    });
    renderPage(<BookingHighlights booking={{ ...booking, isGroupOrder: true, groupName: "12A1" }} />);
    fireEvent.click(screen.getByRole("button", { name: "Tải danh sách đóng gói" }));
    await waitFor(() => expect(saveFile).toHaveBeenCalledWith(expect.anything(), "danh-sach-dong-goi-CK-005.xlsx"));
    fireEvent.click(screen.getByRole("button", { name: "Mã chuyển khoản" }));
    expect(await screen.findByText("Chưa cấu hình tài khoản")).toBeInTheDocument();
  });

  it("shows the VietQR code with the amount due", async () => {
    mockApi({
      [`GET ${PATH}/vietqr`]: { bookingCode: "CK-005", paymentType: "DEPOSIT", bankName: "VCB", accountNumber: "123456", accountName: "CHICKIE", amount: 350000, memo: "CK005 4567", qrImageUrl: "https://img.vietqr.io/x.png" },
    });
    renderPage(<BookingHighlights booking={booking} />);
    fireEvent.click(screen.getByRole("button", { name: "Mã chuyển khoản" }));
    expect(await screen.findByText(/350\.000/)).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Mã VietQR cho đơn CK-005" })).toHaveAttribute("src", "https://img.vietqr.io/x.png");
  });
});

describe("HandoverSection", () => {
  it("needs photos and a signature for store pickup", async () => {
    const api = mockApi({
      [`GET ${PATH}/handovers`]: [],
      [`POST ${PATH}/handover`]: {},
      "POST /api/admin/uploads/images/batch": [{ url: "/uploads/images/a.jpg" }],
    });
    renderPage(<HandoverSection booking={booking} />);
    fireEvent.click(screen.getByRole("button", { name: "Lập biên bản giao đồ" }));
    const submit = () => fireEvent.click(screen.getByRole("button", { name: "Lưu thay đổi" }));
    submit();
    expect(screen.getByText("Vui lòng tải lên ít nhất 1 ảnh")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/Ảnh hiện trạng/), { target: { files: [new File(["x"], "a.jpg", { type: "image/jpeg" })] } });
    await screen.findByRole("button", { name: "Xóa ảnh 1" });
    submit();
    expect(screen.getByText("Vui lòng để khách ký xác nhận")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "ký" }));
    submit();
    await waitFor(() =>
      expect(api.lastCall("POST", `${PATH}/handover`)?.body).toEqual({
        evidenceImages: ["/uploads/images/a.jpg"],
        signatureDataUrl: "data:image/png;base64,AA==",
      })
    );
  });

  it("lists past records", async () => {
    mockApi({
      [`GET ${PATH}/handovers`]: [{ id: 8, type: "DELIVERY", evidenceImages: ["/a.jpg"], customerSignatureUrl: "/s.png", createdBy: "lan", createdAt: "2026-01-01T00:00:00" }],
    });
    renderPage(<HandoverSection booking={{ ...booking, status: "COMPLETED" }} />);
    expect(await screen.findByText("BB-8")).toBeInTheDocument();
    expect(screen.getByText("Chờ khách xác nhận")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});

describe("EmailHistorySection and ChangeVariantModal", () => {
  it("resends the chosen email", async () => {
    const api = mockApi({
      [`GET ${PATH}/notifications`]: [{ id: 1, recipientEmail: "thu@example.com", templateType: "BOOKING_CONFIRMATION", status: "FAILED", errorMessage: "SMTP lỗi", createdAt: "2026-01-01T00:00:00" }],
      [`POST ${PATH}/resend-email`]: { status: "SENT" },
    });
    renderPage(<EmailHistorySection booking={booking} />);
    expect(await screen.findByText("SMTP lỗi")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Loại email"), { target: { value: "RETURN_REMINDER" } });
    fireEvent.click(screen.getByRole("button", { name: "Gửi lại" }));
    await waitFor(() => expect(api.lastCall("POST", `${PATH}/resend-email`)?.body).toEqual({ templateType: "RETURN_REMINDER" }));
  });

  it("offers only other sizes when changing a member's outfit", async () => {
    const api = mockApi({
      "GET /api/admin/products/3": { id: 3, variants: [{ id: 30, size: "S", color: "Trắng" }, { id: 31, size: "M", color: "Trắng" }] },
      [`PATCH ${PATH}/items/1/variant`]: booking,
    });
    const onClose = vi.fn();
    renderPage(<ChangeVariantModal bookingId={5} item={booking.items[0]} onClose={onClose} />);
    await screen.findByRole("option", { name: "M · Trắng" });
    expect(screen.queryByRole("option", { name: "S · Trắng" })).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Size mới"), { target: { value: "31" } });
    fireEvent.change(screen.getByLabelText("Lý do đổi"), { target: { value: "Chật" } });
    fireEvent.click(screen.getByRole("button", { name: "Lưu thay đổi" }));
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(api.lastCall("PATCH", `${PATH}/items/1/variant`)?.body).toEqual({ variantId: 31, reason: "Chật" });
  });
});

describe("BulkBookingModal", () => {
  const row = (rowNumber: number, variantId: number | null, available: boolean) => ({
    rowNumber,
    memberName: `Bạn ${rowNumber}`,
    variantId,
    productName: "Áo cử nhân",
    available,
    error: available ? null : "Hết size",
    options: [
      { variantId: 1, size: "S", color: "Đen", remaining: 5 },
      { variantId: 2, size: "M", color: "Đen", remaining: 5 },
    ],
  });
  const totals = { discountPercent: 10, grossRental: 100, discountAmount: 10, totalRental: 90, totalDeposit: 50 };
  const BASE = "/api/admin/bookings";

  it("keeps members whose size did not match until staff fix every row", async () => {
    const api = mockApi({
      [`POST ${BASE}/bulk-parse`]: { ...totals, rows: [row(1, 1, true), row(2, null, false), row(3, null, false)], totalMembers: 3, availableMembers: 1, canCreate: false },
      [`POST ${BASE}/bulk-check`]: ({ body }: { body: unknown }) => {
        const { members } = body as { members: { variantId: number }[] };
        return { ...totals, rows: members.map((member, index) => row(index + 1, member.variantId, true)), totalMembers: members.length, availableMembers: members.length, canCreate: true };
      },
      [`POST ${BASE}/bulk-create`]: booking,
    });
    const onCreated = vi.fn();
    renderPage(<BulkBookingModal onClose={vi.fn()} onCreated={onCreated} />);
    const submit = screen.getByRole("button", { name: "Tạo đơn" });
    expect(submit).toBeDisabled();
    fireEvent.change(screen.getByLabelText("Tải lên danh sách Excel"), { target: { files: [new File(["x"], "lop.xlsx")] } });

    fireEvent.change(await screen.findByLabelText("Size của Bạn 2"), { target: { value: "2" } });
    await screen.findByText("2/3 thành viên có đồ phù hợp");
    expect(screen.getByText("Bạn 3")).toBeInTheDocument();
    expect(submit).toBeDisabled();

    fireEvent.change(screen.getByLabelText("Size của Bạn 3"), { target: { value: "1" } });
    await waitFor(() => expect(submit).toBeEnabled());
    fireEvent.change(screen.getByLabelText("Tên lớp / nhóm"), { target: { value: "12A1" } });
    fireEvent.change(screen.getByLabelText("Người đại diện"), { target: { value: "Thư" } });
    fireEvent.change(screen.getByLabelText("Số điện thoại"), { target: { value: "0901234567" } });
    fireEvent.click(submit);
    await waitFor(() => expect(onCreated).toHaveBeenCalled());
    const body = api.lastCall("POST", `${BASE}/bulk-create`)?.body as { members: { variantId: number }[] };
    expect(body.members.map((member) => member.variantId)).toEqual([1, 2, 1]);
  });
});
