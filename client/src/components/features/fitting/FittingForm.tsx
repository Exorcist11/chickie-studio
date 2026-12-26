"use client";

import * as React from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button, DatePicker, Textarea, TextField } from "@/components/ui";
import { CopyButton } from "@/components/common/CopyButton";
import { useShopSettings } from "@/components/providers/ShopSettingsProvider";
import { Link } from "@/i18n/navigation";
import { createFitting } from "@/lib/api/fitting";
import { getApiErrorMessage } from "@/lib/api/http";
import { addDays, formatDate, toIsoDate } from "@/lib/format";
import { FittingAppointment } from "@/types/fitting";
import { ProductListItem } from "@/types/product";
import { createFittingSchema, FittingInput, FittingValues } from "./fitting.schema";
import { SlotPicker } from "./SlotPicker";
import { WishlistPicker } from "./WishlistPicker";

const MAX_DAYS_AHEAD = 60;

export interface FittingFormProps {
  products: ProductListItem[];
  initialProductId?: number;
}

export const FittingForm: React.FC<FittingFormProps> = ({ products, initialProductId }) => {
  const t = useTranslations("fitting");
  const { address } = useShopSettings();
  const [wishlistIds, setWishlistIds] = React.useState<number[]>(
    products.some(({ id }) => id === initialProductId) ? [initialProductId as number] : []
  );
  const [appointment, setAppointment] = React.useState<FittingAppointment | null>(null);
  const [submitError, setSubmitError] = React.useState("");
  const [refreshKey, setRefreshKey] = React.useState(0);
  const today = new Date();

  const {
    register,
    control,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<FittingInput, unknown, FittingValues>({
    resolver: zodResolver(createFittingSchema(t)),
    defaultValues: {
      appointmentDate: toIsoDate(addDays(today, 1)),
      timeSlot: "",
      customerName: "",
      customerPhone: "",
      customerEmail: "",
      note: "",
    },
  });
  const date = watch("appointmentDate");

  const onSubmit = async (values: FittingValues) => {
    setSubmitError("");
    try {
      setAppointment(
        await createFitting({
          ...values,
          customerEmail: values.customerEmail || undefined,
          note: values.note || undefined,
          wishlistProductIds: wishlistIds,
        })
      );
    } catch (error) {
      setSubmitError(getApiErrorMessage(error, t("submitError")));
      setRefreshKey((key) => key + 1);
    }
  };

  if (appointment) {
    return (
      <div role="status" className="rounded-2xl bg-white border border-line p-6 sm:p-8 shadow-card text-center space-y-4">
        <CheckCircle2 className="w-12 h-12 mx-auto text-success" aria-hidden="true" />
        <h2 className="font-serif text-2xl font-medium text-ink">{t("successTitle")}</h2>
        <p className="flex items-center justify-center gap-2 font-mono font-bold text-burgundy">
          {appointment.appointmentCode}
          <CopyButton value={appointment.appointmentCode} label={t("copyCode")} />
        </p>
        <p className="text-sm text-ink">
          {t("successDetail", {
            slot: appointment.timeSlot,
            date: formatDate(appointment.appointmentDate),
            address,
          })}
        </p>
        <Link
          href={`/dat-lich-thu-do/huy?code=${encodeURIComponent(appointment.appointmentCode)}`}
          className="inline-block text-sm text-burgundy hover:underline"
        >
          {t("cancelLink")}
        </Link>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      className="rounded-2xl bg-white border border-line p-5 sm:p-8 shadow-card space-y-5"
    >
      <Controller
        control={control}
        name="appointmentDate"
        render={({ field }) => (
          <DatePicker
            label={t("date")}
            required
            value={field.value}
            minDate={toIsoDate(today)}
            maxDate={toIsoDate(addDays(today, MAX_DAYS_AHEAD))}
            onChange={(value) => {
              field.onChange(value);
              setValue("timeSlot", "");
            }}
            error={errors.appointmentDate?.message}
          />
        )}
      />
      <Controller
        control={control}
        name="timeSlot"
        render={({ field }) => (
          <SlotPicker
            date={date}
            value={field.value}
            onChange={field.onChange}
            error={errors.timeSlot?.message}
            refreshKey={refreshKey}
          />
        )}
      />
      <WishlistPicker products={products} selectedIds={wishlistIds} onChange={setWishlistIds} />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <TextField label={t("name")} required error={errors.customerName?.message} {...register("customerName")} />
        <TextField label={t("phone")} type="tel" required error={errors.customerPhone?.message} {...register("customerPhone")} />
      </div>
      <TextField label={t("email")} type="email" hint={t("emailHint")} error={errors.customerEmail?.message} {...register("customerEmail")} />
      <Textarea label={t("note")} maxLength={255} {...register("note")} />
      {submitError && <p role="alert" className="text-sm text-danger">{submitError}</p>}
      <Button type="submit" className="w-full" isLoading={isSubmitting}>{t("submit")}</Button>
    </form>
  );
};
