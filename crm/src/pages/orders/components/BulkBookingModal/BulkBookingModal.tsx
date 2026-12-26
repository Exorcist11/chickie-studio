import React, { useRef, useState } from "react";
import { Download, FileSpreadsheet } from "lucide-react";
import { useTranslation } from "react-i18next";
import { z } from "zod";
import { FormModal } from "../../../../components/common/FormModal";
import { Button } from "../../../../components/ui/Button";
import { Select } from "../../../../components/ui/Select";
import { TextField } from "../../../../components/ui/TextField";
import { bookingKeys } from "../../../../hooks/queries/bookingKeys";
import { useApiMutation } from "../../../../hooks/useApiMutation";
import { useZodForm } from "../../../../hooks/useZodForm";
import { cn } from "../../../../lib/cn";
import { bookingService } from "../../../../services/booking.service";
import { BookingResponse, BulkCreateInput, BulkMemberInput, BulkPreview, BulkPreviewRow } from "../../../../types/booking";
import { addDays, formatCurrency, toIsoDate } from "../../../../utils/format";
import { saveFile } from "../../../../utils/saveFile";
import { mergeCheckedRows } from "./mergeCheckedRows";
import { optionalEmail, optionalText, phone, requiredText } from "../../../../utils/validators";

const DEFAULT_RENTAL_DAYS = 2;

const bulkSchema = z
  .object({
    groupName: requiredText(100),
    customerName: requiredText(100),
    customerPhone: phone,
    customerEmail: optionalEmail,
    note: optionalText(500),
    rentalStartDate: z.string().min(1, "validation.required"),
    rentalEndDate: z.string().min(1, "validation.required"),
  })
  .refine((booking) => booking.rentalEndDate >= booking.rentalStartDate, {
    path: ["rentalEndDate"],
    message: "validation.endAfterStart",
  });

const toMembers = (rows: BulkPreviewRow[]): BulkMemberInput[] =>
  rows
    .filter((row) => row.variantId)
    .map((row) => ({
      memberName: row.memberName ?? "",
      memberPhone: row.memberPhone ?? undefined,
      variantId: row.variantId as number,
    }));

export interface BulkBookingModalProps {
  onClose: () => void;
  onCreated: (booking: BookingResponse) => void;
}

/** Tạo đơn nhóm / lớp từ file Excel: tải mẫu, đọc file, sửa size rồi tạo đơn (BOK-008). */
export const BulkBookingModal: React.FC<BulkBookingModalProps> = ({ onClose, onCreated }) => {
  const { t } = useTranslation();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<BulkPreview>();
  const form = useZodForm(bulkSchema, {
    groupName: "",
    customerName: "",
    customerPhone: "",
    customerEmail: "",
    note: "",
    rentalStartDate: toIsoDate(addDays(new Date(), 1)),
    rentalEndDate: toIsoDate(addDays(new Date(), DEFAULT_RENTAL_DAYS)),
  });
  const { rentalStartDate, rentalEndDate } = form.values;

  const templateMutation = useApiMutation({
    mutationFn: bookingService.downloadBulkTemplate,
    onSuccess: (blob) => saveFile(blob, "mau-don-nhom.xlsx"),
  });
  const parseMutation = useApiMutation({
    mutationFn: (file: File) => bookingService.parseBulkExcel(file, rentalStartDate, rentalEndDate),
    onSuccess: setPreview,
  });
  const checkMutation = useApiMutation({
    mutationFn: ({ rows, startDate, endDate }: { rows: BulkPreviewRow[]; startDate: string; endDate: string }) =>
      bookingService.checkBulkBooking({ rentalStartDate: startDate, rentalEndDate: endDate, members: toMembers(rows) }),
    onSuccess: (checked, { rows }) => setPreview(mergeCheckedRows(rows, checked)),
  });
  const createMutation = useApiMutation({
    mutationFn: (data: BulkCreateInput) => bookingService.createBulkBooking(data),
    successMessage: t("orders.bulk.success"),
    invalidateKeys: [bookingKeys.all],
    onSuccess: onCreated,
  });

  const handleDateChange = (field: "rentalStartDate" | "rentalEndDate", value: string) => {
    form.setValue(field, value);
    const dates = { startDate: rentalStartDate, endDate: rentalEndDate, [field === "rentalStartDate" ? "startDate" : "endDate"]: value };
    if (preview?.rows.some((row) => row.variantId) && dates.startDate && dates.endDate >= dates.startDate) checkMutation.mutate({ rows: preview.rows, ...dates });
  };

  const handleVariantChange = (row: BulkPreviewRow, variantId: number) => {
    if (!preview) return;
    const rows = preview.rows.map((item) => (item.rowNumber === row.rowNumber ? { ...item, variantId } : item));
    checkMutation.mutate({ rows, startDate: rentalStartDate, endDate: rentalEndDate });
  };

  const handleSubmit = () => {
    const data = form.validate();
    if (data && preview) createMutation.mutate({ ...data, members: toMembers(preview.rows) });
  };

  return (
    <FormModal
      title={t("orders.bulk.title")}
      subtitle={t("orders.bulk.subtitle")}
      maxWidth="2xl"
      onClose={onClose}
      onSubmit={handleSubmit}
      submitText={t("orders.bulk.submit")}
      isDisabled={!preview?.canCreate || checkMutation.isPending}
      isSubmitting={createMutation.isPending}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label={t("orders.bulk.groupName")} value={form.values.groupName} onChange={(e) => form.setValue("groupName", e.target.value)} error={form.errorOf("groupName")} />
        <TextField label={t("orders.bulk.representative")} value={form.values.customerName} onChange={(e) => form.setValue("customerName", e.target.value)} error={form.errorOf("customerName")} />
        <TextField label={t("orders.phone")} value={form.values.customerPhone} onChange={(e) => form.setValue("customerPhone", e.target.value)} error={form.errorOf("customerPhone")} />
        <TextField label={t("customers.email")} value={form.values.customerEmail} onChange={(e) => form.setValue("customerEmail", e.target.value)} error={form.errorOf("customerEmail")} />
        <TextField type="date" label={t("orders.bulk.startDate")} min={toIsoDate(new Date())} value={rentalStartDate} onChange={(e) => handleDateChange("rentalStartDate", e.target.value)} error={form.errorOf("rentalStartDate")} />
        <TextField type="date" label={t("orders.bulk.endDate")} min={rentalStartDate} value={rentalEndDate} onChange={(e) => handleDateChange("rentalEndDate", e.target.value)} error={form.errorOf("rentalEndDate")} />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="button" size="sm" variant="secondary" leftIcon={<Download className="h-4 w-4" />} isLoading={templateMutation.isPending} onClick={() => templateMutation.mutate()}>
          {t("orders.bulk.downloadTemplate")}
        </Button>
        <Button type="button" size="sm" variant="outline" leftIcon={<FileSpreadsheet className="h-4 w-4" />} isLoading={parseMutation.isPending} onClick={() => fileInputRef.current?.click()}>
          {t("orders.bulk.uploadFile")}
        </Button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".xlsx"
          aria-label={t("orders.bulk.uploadFile")}
          className="sr-only"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) parseMutation.mutate(file);
          }}
        />
      </div>
      {preview && (
        <>
          <p className="text-sm">
            {t("orders.bulk.availableCount", { available: preview.availableMembers, total: preview.totalMembers })}
          </p>
          <div className="max-h-80 overflow-auto rounded-lg border border-line">
            <table className="w-full text-left text-sm">
              <thead className="bg-warm-white text-xs text-ink-muted">
                <tr>
                  <th className="p-2">#</th>
                  <th className="p-2">{t("orders.bulk.member")}</th>
                  <th className="p-2">{t("reports.product")}</th>
                  <th className="p-2">{t("orders.bulk.size")}</th>
                  <th className="p-2">{t("common.status")}</th>
                </tr>
              </thead>
              <tbody>
                {preview.rows.map((row) => (
                  <tr key={row.rowNumber} className={cn("border-t border-line", !row.available && "bg-red-50")}>
                    <td className="p-2">{row.rowNumber}</td>
                    <td className="p-2">
                      {row.memberName}
                      <span className="block text-xs text-ink-muted">{row.memberPhone}</span>
                    </td>
                    <td className="p-2">{row.productName ?? "-"}</td>
                    <td className="p-2">
                      {row.options.length > 0 ? (
                        <Select
                          aria-label={t("orders.bulk.sizeOf", { name: row.memberName })}
                          value={String(row.variantId ?? "")}
                          onChange={(event) => handleVariantChange(row, Number(event.target.value))}
                          options={[
                            ...(row.variantId ? [] : [{ value: "", label: t("orders.changeVariant.choose") }]),
                            ...row.options.map((option) => ({
                              value: String(option.variantId),
                              label: t("orders.bulk.sizeOption", { size: option.size, color: option.color, count: option.remaining }),
                            })),
                          ]}
                        />
                      ) : (
                        [row.size, row.color].filter(Boolean).join(" · ") || "-"
                      )}
                    </td>
                    <td className={cn("p-2", !row.available && "text-danger")}>{row.available ? t("orders.bulk.available") : row.error}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="space-y-1 text-right text-sm">
            <p>{t("orders.bulk.gross", { amount: formatCurrency(preview.grossRental) })}</p>
            <p>{t("orders.bulk.discount", { percent: preview.discountPercent, amount: formatCurrency(preview.discountAmount) })}</p>
            <p className="font-semibold">{t("orders.bulk.total", { amount: formatCurrency(preview.totalRental) })}</p>
            <p>{t("orders.bulk.deposit", { amount: formatCurrency(preview.totalDeposit) })}</p>
          </div>
        </>
      )}
    </FormModal>
  );
};
