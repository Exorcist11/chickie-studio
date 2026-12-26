import * as React from "react";
import { useTranslations } from "next-intl";
import type { UploadedFile } from "@/components/ui";
import { AppliedCoupon, applyCoupon } from "@/lib/api/coupon";
import { getApiErrorMessage } from "@/lib/api/http";
import { uploadImage } from "@/lib/api/upload";
import { VIETNAM_PHONE_REGEX } from "./booking.schema";

const STUDENT_DISCOUNT_RATE = 0.1;

interface UseDiscountInput {
  /** Tiền thuê món chính, cơ sở tính ưu đãi học sinh - sinh viên */
  mainRental: number;
  /** Tiền thuê toàn đơn, cơ sở tính mã giảm giá */
  totalRental: number;
  phone: string;
}

/** Mã giảm giá và ưu đãi HSSV: khách chỉ dùng được một trong hai (CUS-003, CUS-004). */
export function useDiscount({ mainRental, totalRental, phone }: UseDiscountInput) {
  const t = useTranslations("discount");
  const [code, setCode] = React.useState("");
  const [coupon, setCoupon] = React.useState<AppliedCoupon | null>(null);
  const [couponError, setCouponError] = React.useState("");
  const [isApplying, setIsApplying] = React.useState(false);
  const [isStudent, setIsStudent] = React.useState(false);
  const [studentCard, setStudentCard] = React.useState<UploadedFile[]>([]);
  const cleanPhone = phone.replace(/\s+/g, "");

  // Mức giảm phụ thuộc tiền thuê và số điện thoại nên phải áp dụng lại khi các giá trị này đổi
  React.useEffect(() => {
    setCoupon((current) => {
      if (current) setCouponError(t("reapply"));
      return null;
    });
  }, [totalRental, cleanPhone, t]);

  const apply = async () => {
    if (!code.trim()) return setCouponError(t("codeRequired"));
    if (!VIETNAM_PHONE_REGEX.test(cleanPhone)) return setCouponError(t("phoneRequired"));
    setIsApplying(true);
    setCouponError("");
    try {
      setCoupon(await applyCoupon(code.trim(), totalRental, cleanPhone));
    } catch (error) {
      setCouponError(getApiErrorMessage(error, t("applyError")));
    } finally {
      setIsApplying(false);
    }
  };

  const removeCoupon = () => {
    setCoupon(null);
    setCode("");
    setCouponError("");
  };

  const changeStudent = (checked: boolean) => {
    setIsStudent(checked);
    if (checked) removeCoupon();
    else setStudentCard([]);
  };

  const discountAmount = isStudent
    ? Math.round(mainRental * STUDENT_DISCOUNT_RATE)
    : (coupon?.discountAmount ?? 0);

  /** Tải ảnh thẻ (nếu có) rồi trả về các trường gửi kèm yêu cầu đặt thuê. */
  const buildRequestFields = async () => {
    if (!isStudent) return { couponCode: coupon?.code };
    const file = studentCard[0]?.file;
    if (!file) throw new Error(t("studentCardRequired"));
    return { studentDiscount: true, studentCardImageUrl: await uploadImage(file) };
  };

  return {
    code,
    setCode,
    coupon,
    couponError,
    isApplying,
    apply,
    removeCoupon,
    isStudent,
    changeStudent,
    studentCard,
    setStudentCard,
    discountAmount,
    buildRequestFields,
  };
}

export type DiscountState = ReturnType<typeof useDiscount>;
