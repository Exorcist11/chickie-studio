"use client";

import * as React from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { Button, DateRangeField, Select, Textarea, TextField } from "@/components/ui";
import { useShopSettings } from "@/components/providers/ShopSettingsProvider";
import { useRouter } from "@/i18n/navigation";
import { createComboBooking } from "@/lib/api/combo";
import { getApiErrorMessage } from "@/lib/api/http";
import { addDays, countRentalDays, formatVnd, toIsoDate } from "@/lib/format";
import { Combo, ComboProduct } from "@/types/combo";
import {
  ComboBookingInput,
  ComboBookingValues,
  createComboBookingSchema,
} from "./comboBooking.schema";

export interface ComboBookingFormProps {
  combo: Combo;
}

const toVariantOptions = (product: ComboProduct, placeholder: string) => [
  ...(product.variants.length === 1 ? [] : [{ value: "", label: placeholder }]),
  ...product.variants.map(({ id, size, color }) => ({
    value: id,
    label: [size, color].filter(Boolean).join(" • "),
  })),
];

export const ComboBookingForm: React.FC<ComboBookingFormProps> = ({ combo }) => {
  const t = useTranslations("combo.form");
  const router = useRouter();
  const { address, maxRentalDays } = useShopSettings();
  const [submitError, setSubmitError] = React.useState("");
  const today = toIsoDate(new Date());

  const {
    register,
    control,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<ComboBookingInput, unknown, ComboBookingValues>({
    resolver: zodResolver(createComboBookingSchema(t, today, maxRentalDays)),
    defaultValues: {
      variantIds: combo.products.map(({ variants }) =>
        variants.length === 1 ? String(variants[0].id) : ""
      ),
      rentalStartDate: toIsoDate(addDays(new Date(), 1)),
      rentalEndDate: toIsoDate(addDays(new Date(), 1)),
      customerName: "",
      customerPhone: "",
      customerEmail: "",
      deliveryMethod: "PICKUP_STORE",
      deliveryAddress: "",
      note: "",
    },
  });
  const [startDate, endDate, deliveryMethod] = watch([
    "rentalStartDate",
    "rentalEndDate",
    "deliveryMethod",
  ]);
  const rentalDays = countRentalDays(startDate, endDate);
  const rentalFee = combo.rentalPrice * rentalDays;

  const onSubmit = async ({ variantIds, ...values }: ComboBookingValues) => {
    setSubmitError("");
    try {
      const booking = await createComboBooking({
        ...values,
        comboId: combo.id,
        variantIds: variantIds.map(Number),
        note: values.note || undefined,
        deliveryAddress:
          values.deliveryMethod === "SHIP_TO_ADDRESS" ? values.deliveryAddress : undefined,
      });
      router.push(`/booking/success/${booking.bookingCode}`);
    } catch (error) {
      setSubmitError(getApiErrorMessage(error, t("submitError")));
    }
  };

  const summary = [
    { label: t("rental", { days: rentalDays }), value: rentalFee },
    { label: t("deposit"), value: combo.depositPrice },
  ];

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      className="rounded-2xl bg-white border border-line p-5 sm:p-7 shadow-card space-y-5"
    >
      <h2 className="font-serif text-xl font-medium text-ink">{t("title")}</h2>

      {combo.products.map((product, index) => (
        <Select
          key={product.id}
          label={t("variantOf", { name: product.name })}
          options={toVariantOptions(product, t("chooseVariant"))}
          error={errors.variantIds?.[index]?.message}
          {...register(`variantIds.${index}`)}
        />
      ))}

      <Controller
        control={control}
        name="rentalStartDate"
        render={({ field }) => (
          <DateRangeField
            label={t("dates")}
            required
            minDate={today}
            startDate={field.value}
            endDate={endDate}
            onStartDateChange={field.onChange}
            onEndDateChange={(value) =>
              setValue("rentalEndDate", value, { shouldValidate: true })
            }
            error={errors.rentalStartDate?.message ?? errors.rentalEndDate?.message}
          />
        )}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <TextField label={t("name")} required error={errors.customerName?.message} {...register("customerName")} />
        <TextField label={t("phone")} type="tel" required error={errors.customerPhone?.message} {...register("customerPhone")} />
      </div>
      <TextField label={t("email")} type="email" required error={errors.customerEmail?.message} {...register("customerEmail")} />
      <Select
        label={t("delivery")}
        options={[
          { value: "PICKUP_STORE", label: t("pickup", { address }) },
          { value: "SHIP_TO_ADDRESS", label: t("ship") },
        ]}
        {...register("deliveryMethod")}
      />
      {deliveryMethod === "SHIP_TO_ADDRESS" && (
        <TextField label={t("address")} required error={errors.deliveryAddress?.message} {...register("deliveryAddress")} />
      )}
      <Textarea label={t("note")} maxLength={500} {...register("note")} />

      <dl className="rounded-xl bg-ivory/50 border border-line p-4 space-y-2 text-sm">
        {summary.map(({ label, value }) => (
          <div key={label} className="flex justify-between text-ink-muted">
            <dt>{label}</dt>
            <dd className="font-medium text-ink">{formatVnd(value)}</dd>
          </div>
        ))}
        <div className="flex justify-between border-t border-line pt-2 font-semibold">
          <dt>{t("total")}</dt>
          <dd className="text-lg text-burgundy">{formatVnd(rentalFee + combo.depositPrice)}</dd>
        </div>
      </dl>

      {submitError && <p role="alert" className="text-sm text-danger">{submitError}</p>}
      <Button type="submit" className="w-full" isLoading={isSubmitting}>{t("submit")}</Button>
    </form>
  );
};
