import { fireEvent, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { mockApi } from "../../test/mockApi";
import { renderPage } from "../../test/renderPage";
import { SettingsPage } from "./SettingsPage";

const PATH = "/api/admin/system-settings";
const settings = {
  shopName: "Chickie Studio",
  hotline: "0901234567",
  complaintHotline: "",
  zaloPhone: "",
  facebookUrl: "",
  address: "1 Lê Lợi",
  openHours: "8:00 - 21:00",
  clothingBufferDays: 1,
  cameraBufferDays: 0,
  maxRentalDays: 14,
  defaultDepositRatePercent: 30,
  holdDurationMinutes: 120,
  bankBin: "",
  bankCode: "",
  bankName: "",
  bankAccountNumber: "",
  bankAccountName: "",
  mailSenderName: "Chickie",
  mailSenderEmail: "",
  announcementText: "",
  announcementLink: "",
};

describe("SettingsPage", () => {
  it("saves valid settings with numeric fields as numbers", async () => {
    const api = mockApi({ [`GET ${PATH}`]: settings, [`PUT ${PATH}`]: settings });
    renderPage(<SettingsPage />);
    fireEvent.change(await screen.findByLabelText("Số ngày thuê tối đa"), { target: { value: "20" } });
    fireEvent.click(screen.getByRole("button", { name: "Lưu thay đổi" }));
    await waitFor(() => expect(api.lastCall("PUT", PATH)?.body).toEqual({ ...settings, maxRentalDays: 20 }));
  });

  it("rejects out-of-range numbers, bad links and a half-filled bank account", async () => {
    const api = mockApi({ [`GET ${PATH}`]: settings, [`PUT ${PATH}`]: settings });
    renderPage(<SettingsPage />);
    fireEvent.change(await screen.findByLabelText("Tỷ lệ cọc mặc định (%)"), { target: { value: "" } });
    fireEvent.change(screen.getByLabelText("Số ngày thuê tối đa"), { target: { value: "90" } });
    fireEvent.change(screen.getByLabelText("Đường dẫn Facebook"), { target: { value: "javascript:alert(1)" } });
    fireEvent.click(screen.getByRole("button", { name: "Lưu thay đổi" }));
    expect(screen.getByText("Giá trị nằm ngoài khoảng cho phép")).toBeInTheDocument();
    expect(screen.getByText("Đường dẫn không hợp lệ")).toBeInTheDocument();
    expect(screen.getByText("Vui lòng nhập thông tin này")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Tỷ lệ cọc mặc định (%)"), { target: { value: "30" } });
    fireEvent.change(screen.getByLabelText("Số ngày thuê tối đa"), { target: { value: "14" } });
    fireEvent.change(screen.getByLabelText("Đường dẫn Facebook"), { target: { value: "" } });
    fireEvent.change(screen.getByLabelText("Mã BIN ngân hàng (6 số)"), { target: { value: "970436" } });
    fireEvent.click(screen.getByRole("button", { name: "Lưu thay đổi" }));
    expect(screen.getAllByText("Vui lòng nhập thông tin này")).toHaveLength(2);
    expect(api.lastCall("PUT", PATH)).toBeUndefined();
  });
});
