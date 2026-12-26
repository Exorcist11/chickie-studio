"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { Button, TextField } from "@/components/ui";
import { Link } from "@/i18n/navigation";
import { cancelFitting } from "@/lib/api/fitting";
import { getApiErrorMessage } from "@/lib/api/http";
import { CancelInput, CancelValues, createCancelSchema } from "./fitting.schema";

export interface FittingCancelFormProps {
  initialCode?: string;
}

export const FittingCancelForm: React.FC<FittingCancelFormProps> = ({ initialCode = "" }) => {
  const t = useTranslations("fitting");
  const [isCancelled, setIsCancelled] = React.useState(false);
  const [submitError, setSubmitError] = React.useState("");
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CancelInput, unknown, CancelValues>({
    resolver: zodResolver(createCancelSchema(t)),
    defaultValues: { appointmentCode: initialCode, phone: "" },
  });

  const onSubmit = async ({ appointmentCode, phone }: CancelValues) => {
    setSubmitError("");
    try {
      await cancelFitting(appointmentCode, phone);
      setIsCancelled(true);
    } catch (error) {
      setSubmitError(getApiErrorMessage(error, t("cancelError")));
    }
  };

  if (isCancelled) {
    return (
      <div role="status" className="rounded-2xl bg-white border border-line p-6 shadow-card text-center space-y-3">
        <p className="font-semibold text-success">{t("cancelled")}</p>
        <Link href="/dat-lich-thu-do" className="text-sm text-burgundy hover:underline">
          {t("rebook")}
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
      <TextField label={t("code")} required error={errors.appointmentCode?.message} {...register("appointmentCode")} />
      <TextField label={t("phone")} type="tel" required error={errors.phone?.message} {...register("phone")} />
      {submitError && <p role="alert" className="text-sm text-danger">{submitError}</p>}
      <Button type="submit" className="w-full" isLoading={isSubmitting}>{t("cancelSubmit")}</Button>
    </form>
  );
};
