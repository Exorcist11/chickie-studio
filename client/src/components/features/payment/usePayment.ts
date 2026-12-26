import * as React from "react";
import { useTranslations } from "next-intl";
import { ApiError, getApiErrorMessage } from "@/lib/api/http";
import { createVnpayUrl, getVietQr } from "@/lib/api/payment";
import { PaymentType, VietQr } from "@/types/payment";

const NOT_CONFIGURED_STATUS = 404;

interface PaymentState {
  qr: VietQr | null;
  isLoading: boolean;
  message: string;
}

/** Đọc mã VietQR của đơn và mở cổng VNPay; số tiền luôn do máy chủ tính (PAY-004, PAY-005). */
export function usePayment(bookingCode: string, isEnabled: boolean) {
  const t = useTranslations("payment");
  const [state, setState] = React.useState<PaymentState>({
    qr: null,
    isLoading: isEnabled,
    message: "",
  });
  const [isRedirecting, setIsRedirecting] = React.useState(false);
  const [vnpayError, setVnpayError] = React.useState("");

  React.useEffect(() => {
    if (!isEnabled) return;
    let isActive = true;
    setState({ qr: null, isLoading: true, message: "" });
    getVietQr(bookingCode, "DEPOSIT")
      .then((qr) => isActive && setState({ qr, isLoading: false, message: "" }))
      .catch((error: unknown) => {
        if (!isActive) return;
        const isNotConfigured =
          error instanceof ApiError && error.status === NOT_CONFIGURED_STATUS;
        const message = isNotConfigured
          ? t("notConfigured")
          : getApiErrorMessage(error, t("loadError"));
        setState({ qr: null, isLoading: false, message });
      });
    return () => {
      isActive = false;
    };
  }, [bookingCode, isEnabled, t]);

  const payWithVnpay = async (type: PaymentType) => {
    setIsRedirecting(true);
    setVnpayError("");
    try {
      window.location.assign(await createVnpayUrl(bookingCode, type));
    } catch (error) {
      setVnpayError(getApiErrorMessage(error, t("vnpayError")));
      setIsRedirecting(false);
    }
  };

  return { ...state, isRedirecting, vnpayError, payWithVnpay };
}
