import { fireEvent, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { mockApi } from "../../test/mockApi";
import { renderPage } from "../../test/renderPage";
import { FittingsPage } from "./FittingsPage";

const PATH = "/api/admin/fitting-appointments";
const appointment = {
  id: 2,
  appointmentCode: "FIT-2",
  customerName: "Minh Thư",
  customerPhone: "0901234567",
  appointmentDate: "2026-12-26",
  timeSlot: "09:00 - 10:00",
  roomNumber: 1,
  status: "CONFIRMED",
  wishlist: [{ id: 1, name: "Váy lụa" }],
};
const routes = { [`GET ${PATH}`]: [appointment], [`PATCH ${PATH}/2/status`]: appointment };

describe("FittingsPage", () => {
  it("moves between days", async () => {
    const api = mockApi(routes);
    renderPage(<FittingsPage />);
    fireEvent.change(screen.getByLabelText("Ngày"), { target: { value: "2026-12-31" } });
    fireEvent.click(screen.getByRole("button", { name: "Ngày sau" }));
    await waitFor(() => expect(api.lastCall("GET", PATH)?.search).toBe("?from=2027-01-01&to=2027-01-01"));
  });

  it("checks a customer in and confirms before cancelling", async () => {
    const api = mockApi(routes);
    renderPage(<FittingsPage />);
    fireEvent.click(await screen.findByRole("button", { name: "Khách đã đến" }));
    await waitFor(() => expect(api.lastCall("PATCH", `${PATH}/2/status`)?.body).toEqual({ status: "ARRIVED" }));
    fireEvent.click(screen.getByRole("button", { name: "Hủy lịch" }));
    fireEvent.click(screen.getByRole("button", { name: "Xác nhận" }));
    await waitFor(() => expect(api.lastCall("PATCH", `${PATH}/2/status`)?.body).toEqual({ status: "CANCELLED" }));
  });
});
