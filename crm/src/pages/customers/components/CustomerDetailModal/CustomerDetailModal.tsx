import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { z } from "zod";
import { ErrorState } from "../../../../components/common/ErrorState";
import { Modal } from "../../../../components/common/Modal";
import { ReasonModal } from "../../../../components/common/ReasonModal";
import { StatusBadge } from "../../../../components/common/StatusBadge";
import { Button } from "../../../../components/ui/Button";
import { Spinner } from "../../../../components/ui/Spinner";
import { TextArea } from "../../../../components/ui/TextArea";
import { TextField } from "../../../../components/ui/TextField";
import { bookingKeys } from "../../../../hooks/queries/bookingKeys";
import { customerKeys } from "../../../../hooks/queries/customerKeys";
import { useApiMutation } from "../../../../hooks/useApiMutation";
import { useZodForm } from "../../../../hooks/useZodForm";
import { PermissionGate } from "../../../../routes/PermissionGate";
import { customerService } from "../../../../services/customer.service";
import { CustomerDetail, UpdateCustomerInput } from "../../../../types/customer";
import { formatCurrency, formatDate, formatDateTime } from "../../../../utils/format";
import { optionalEmail, optionalText, phone, requiredText } from "../../../../utils/validators";

const BLACKLIST_REASON_MIN = 10;

const customerSchema = z.object({
  fullName: requiredText(100),
  phone,
  email: optionalEmail,
  address: optionalText(255),
  note: optionalText(2000),
});

const CustomerForm: React.FC<{ customer: CustomerDetail }> = ({ customer }) => {
  const { t } = useTranslation();
  const form = useZodForm(customerSchema, {
    fullName: customer.fullName,
    phone: customer.phone,
    email: customer.email ?? "",
    address: customer.address ?? "",
    note: customer.note ?? "",
  });
  const updateMutation = useApiMutation({
    mutationFn: (data: UpdateCustomerInput) => customerService.updateCustomer(customer.id, data),
    successMessage: t("customers.updateSuccess"),
    invalidateKeys: [customerKeys.all],
  });

  return (
    <form
      noValidate
      className="grid gap-4 sm:grid-cols-2"
      onSubmit={(event) => {
        event.preventDefault();
        const data = form.validate();
        if (data) updateMutation.mutate(data);
      }}
    >
      <TextField label={t("customers.fullName")} value={form.values.fullName} onChange={(e) => form.setValue("fullName", e.target.value)} error={form.errorOf("fullName")} />
      <TextField label={t("customers.phone")} value={form.values.phone} onChange={(e) => form.setValue("phone", e.target.value)} error={form.errorOf("phone")} />
      <TextField label={t("customers.email")} value={form.values.email} onChange={(e) => form.setValue("email", e.target.value)} error={form.errorOf("email")} />
      <TextField label={t("customers.address")} value={form.values.address} onChange={(e) => form.setValue("address", e.target.value)} error={form.errorOf("address")} />
      <div className="sm:col-span-2">
        <TextArea label={t("customers.generalNote")} rows={2} value={form.values.note} onChange={(e) => form.setValue("note", e.target.value)} error={form.errorOf("note")} />
      </div>
      <div>
        <Button type="submit" size="sm" isLoading={updateMutation.isPending}>
          {t("common.save")}
        </Button>
      </div>
    </form>
  );
};

const CustomerNotes: React.FC<{ customerId: number }> = ({ customerId }) => {
  const { t } = useTranslation();
  const [content, setContent] = useState("");
  const { data: notes = [] } = useQuery({
    queryKey: customerKeys.notes(customerId),
    queryFn: () => customerService.getNotes(customerId),
  });
  const addMutation = useApiMutation({
    mutationFn: (text: string) => customerService.addNote(customerId, text),
    invalidateKeys: [customerKeys.notes(customerId)],
    onSuccess: () => setContent(""),
  });

  return (
    <section className="space-y-3">
      <h3 className="font-semibold">{t("customers.notes")}</h3>
      <div className="flex items-start gap-2">
        <div className="flex-1">
          <TextArea rows={2} aria-label={t("customers.newNote")} placeholder={t("customers.newNote")} value={content} maxLength={2000} onChange={(e) => setContent(e.target.value)} />
        </div>
        <Button size="sm" disabled={!content.trim()} isLoading={addMutation.isPending} onClick={() => addMutation.mutate(content.trim())}>
          {t("customers.addNote")}
        </Button>
      </div>
      <ul className="space-y-2">
        {notes.map((note) => (
          <li key={note.id} className="rounded-lg border border-line bg-warm-white p-3 text-sm">
            <p className="whitespace-pre-wrap">{note.content}</p>
            <p className="mt-1 text-xs text-ink-muted">
              {note.createdBy} · {formatDateTime(note.createdAt)}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
};

export interface CustomerDetailModalProps {
  customerId: number;
  onClose: () => void;
}

/** Hồ sơ khách hàng: thông tin, lịch sử thuê, ghi chú nội bộ và danh sách đen. */
export const CustomerDetailModal: React.FC<CustomerDetailModalProps> = ({ customerId, onClose }) => {
  const { t } = useTranslation();
  const [isReasonOpen, setIsReasonOpen] = useState(false);
  const { data: customer, isError, refetch } = useQuery({
    queryKey: customerKeys.detail(customerId),
    queryFn: () => customerService.getCustomer(customerId),
  });
  const isBlacklisted = Boolean(customer?.isBlacklisted);
  const blacklistMutation = useApiMutation({
    mutationFn: (reason: string) =>
      isBlacklisted ? customerService.removeFromBlacklist(customerId, reason) : customerService.addToBlacklist(customerId, reason),
    successMessage: t(isBlacklisted ? "customers.unblockSuccess" : "customers.blockSuccess"),
    invalidateKeys: [customerKeys.all, bookingKeys.all],
    onSuccess: () => setIsReasonOpen(false),
  });
  const reasonTitle = t(isBlacklisted ? "customers.unblock" : "customers.block");

  const renderBody = () => {
    if (isError) return <ErrorState onRetry={() => refetch()} />;
    if (!customer) return <Spinner />;
    return (
      <div className="space-y-6">
        {isBlacklisted && (
          <div role="alert" className="rounded-lg border border-danger/40 bg-red-50 p-3 text-sm text-danger">
            <p className="font-semibold">{t("customers.blacklisted")}</p>
            <p>{customer.blacklistReason}</p>
            <p className="text-xs">
              {customer.blacklistedBy} · {formatDateTime(customer.blacklistedAt)}
            </p>
          </div>
        )}
        <p className="text-sm text-ink-muted">
          {t("customers.stats", { orders: customer.totalOrders, spent: formatCurrency(customer.totalSpent) })}
        </p>
        <CustomerForm key={customer.phone} customer={customer} />
        <CustomerNotes customerId={customerId} />
        <section className="space-y-3">
          <h3 className="font-semibold">{t("customers.orders")}</h3>
          <ul className="divide-y divide-line rounded-lg border border-line">
            {customer.orders.map((order) => (
              <li key={order.bookingId} className="flex flex-wrap items-center justify-between gap-2 p-3 text-sm">
                <div>
                  <Link to={`/orders?view=${order.bookingId}`} className="font-semibold text-burgundy hover:underline">
                    {order.bookingCode}
                  </Link>
                  <p className="text-xs text-ink-muted">
                    {formatDate(order.rentalStartDate)} – {formatDate(order.rentalEndDate)} · {order.productNames.join(", ")}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  {formatCurrency(order.totalRentalPrice)}
                  <StatusBadge type="order" status={order.status} />
                </div>
              </li>
            ))}
            {customer.orders.length === 0 && <li className="p-3 text-sm text-ink-muted">{t("common.empty")}</li>}
          </ul>
        </section>
      </div>
    );
  };

  return (
    <>
      <Modal
        open
        onClose={onClose}
        title={customer?.fullName ?? t("customers.customer")}
        maxWidth="2xl"
        footer={
          customer && (
            <PermissionGate allowedRoles="ROLE_ADMIN">
              <Button variant={isBlacklisted ? "secondary" : "destructive"} onClick={() => setIsReasonOpen(true)}>
                {reasonTitle}
              </Button>
            </PermissionGate>
          )
        }
      >
        {renderBody()}
      </Modal>
      {isReasonOpen && (
        <ReasonModal
          title={reasonTitle}
          description={t(isBlacklisted ? "customers.unblockDescription" : "customers.blockDescription")}
          label={t("customers.reason")}
          minLength={BLACKLIST_REASON_MIN}
          isDestructive={!isBlacklisted}
          isSubmitting={blacklistMutation.isPending}
          onClose={() => setIsReasonOpen(false)}
          onConfirm={(reason) => blacklistMutation.mutate(reason)}
        />
      )}
    </>
  );
};
