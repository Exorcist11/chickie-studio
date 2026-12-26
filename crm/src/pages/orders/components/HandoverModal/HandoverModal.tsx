import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { FormModal } from "../../../../components/common/FormModal";
import { ImageUrlField } from "../../../../components/common/ImageUrlField";
import { SignaturePad } from "../../../../components/common/SignaturePad";
import { TextArea } from "../../../../components/ui/TextArea";
import { bookingKeys } from "../../../../hooks/queries/bookingKeys";
import { useApiMutation } from "../../../../hooks/useApiMutation";
import { bookingService } from "../../../../services/booking.service";
import { BookingResponse, HandoverInput, HandoverType } from "../../../../types/booking";

const MAX_EVIDENCE_IMAGES = 10;

export interface HandoverModalProps {
  booking: BookingResponse;
  type: HandoverType;
  onClose: () => void;
}

/** Lập biên bản giao đồ hoặc nhận trả: ảnh hiện trạng, ghi chú và chữ ký khách. */
export const HandoverModal: React.FC<HandoverModalProps> = ({ booking, type, onClose }) => {
  const { t } = useTranslation();
  const [evidenceImages, setEvidenceImages] = useState<string[]>([]);
  const [signatureDataUrl, setSignatureDataUrl] = useState<string>();
  const [staffNote, setStaffNote] = useState("");
  const [error, setError] = useState<"images" | "signature">();
  const isSignatureRequired = type === "DELIVERY" && booking.deliveryMethod === "PICKUP_STORE";

  const mutation = useApiMutation({
    mutationFn: (data: HandoverInput) => bookingService.createHandover(booking.id, type, data),
    successMessage: t("orders.handover.success"),
    invalidateKeys: [bookingKeys.all],
    onSuccess: onClose,
  });

  const handleSubmit = () => {
    if (evidenceImages.length === 0) {
      setError("images");
      return;
    }
    if (isSignatureRequired && !signatureDataUrl) {
      setError("signature");
      return;
    }
    mutation.mutate({ evidenceImages, signatureDataUrl, staffNote: staffNote.trim() || undefined });
  };

  return (
    <FormModal
      title={t(`orders.handover.create.${type}`)}
      subtitle={`${booking.bookingCode} · ${booking.customerName}`}
      maxWidth="xl"
      onClose={onClose}
      onSubmit={handleSubmit}
      isSubmitting={mutation.isPending}
    >
      <ul className="list-inside list-disc text-sm text-ink-muted">
        {booking.items.map((item) => (
          <li key={item.id}>
            {[item.productName, item.variantSize, item.variantColor, item.productItemCode].filter(Boolean).join(" · ")}
          </li>
        ))}
      </ul>
      <ImageUrlField
        required
        label={t("orders.handover.evidenceImages")}
        maxCount={MAX_EVIDENCE_IMAGES}
        value={evidenceImages}
        onChange={(images) => {
          setEvidenceImages(images);
          setError(undefined);
        }}
        error={error === "images" ? t("validation.image") : undefined}
      />
      <TextArea label={t("orders.handover.staffNote")} rows={2} maxLength={255} value={staffNote} onChange={(e) => setStaffNote(e.target.value)} />
      <SignaturePad
        label={t(isSignatureRequired ? "orders.handover.signatureRequired" : "orders.handover.signature")}
        onChange={(signature) => {
          setSignatureDataUrl(signature);
          setError(undefined);
        }}
      />
      {error === "signature" && (
        <p role="alert" className="text-xs text-danger">
          {t("orders.handover.signatureMissing")}
        </p>
      )}
    </FormModal>
  );
};
