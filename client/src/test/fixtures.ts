import { BookingResponse } from "@/types/booking";
import { VietQr } from "@/types/payment";

/** Dữ liệu dùng chung cho các test có bước thanh toán */
export const mockVietQr: VietQr = {
  bookingCode: "BK20261110-8888",
  paymentType: "DEPOSIT",
  bankName: "Ngân hàng Thử Nghiệm",
  accountNumber: "0000111122",
  accountName: "CHICKIE TEST",
  amount: 1000000,
  memo: "CHICKIE BK20261110-8888 5678",
  qrImageUrl: "https://img.vietqr.io/image/test.png",
};

export const mockBooking: BookingResponse = {
  id: 101,
  bookingCode: "BK20261110-8888",
  customerName: "Nguyễn Văn A",
  customerPhone: "0912345678",
  rentalStartDate: "2026-11-20",
  rentalEndDate: "2026-11-22",
  durationDays: 3,
  deliveryMethod: "PICKUP_STORE",
  note: "Lấy đồ buổi sáng",
  status: "PENDING",
  totalRentalPrice: 500000,
  totalDepositPrice: 1000000,
  totalAmount: 1500000,
  createdAt: "2026-10-25T08:00:00Z",
  items: [
    {
      id: 201,
      productId: 1,
      variantId: 701,
      productName: "Váy Dạ Hội Công Chúa Lộng Lẫy",
      variantSize: "M",
      variantColor: "Đỏ Rượu",
      rentalStartDate: "2026-11-20",
      rentalEndDate: "2026-11-22",
      rentalPrice: 500000,
      depositPrice: 1000000,
    },
  ],
};
