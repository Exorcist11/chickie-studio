import React from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { ErrorState } from "../../components/common/ErrorState";
import { PageHeader } from "../../components/common/PageHeader";
import { Button } from "../../components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "../../components/ui/Card";
import { Spinner } from "../../components/ui/Spinner";
import { TextField } from "../../components/ui/TextField";
import { settingsKeys } from "../../hooks/queries/settingsKeys";
import { useApiMutation } from "../../hooks/useApiMutation";
import { useZodForm } from "../../hooks/useZodForm";
import { settingsService } from "../../services/settings.service";
import { SystemSettings } from "../../types/settings";
import { settingsSchema } from "./settingsSchema";

const TEXT_SECTIONS: { key: string; fields: (keyof SystemSettings)[] }[] = [
  { key: "shop", fields: ["shopName", "hotline", "complaintHotline", "zaloPhone", "facebookUrl", "address", "openHours"] },
  { key: "rental", fields: ["clothingBufferDays", "cameraBufferDays", "maxRentalDays", "defaultDepositRatePercent", "holdDurationMinutes"] },
  { key: "bank", fields: ["bankBin", "bankCode", "bankName", "bankAccountNumber", "bankAccountName"] },
  { key: "mail", fields: ["mailSenderName", "mailSenderEmail"] },
  { key: "announcement", fields: ["announcementText", "announcementLink"] },
];

const SettingsForm: React.FC<{ settings: SystemSettings }> = ({ settings }) => {
  const { t } = useTranslation();
  const form = useZodForm(settingsSchema, settings);
  const mutation = useApiMutation({
    mutationFn: settingsService.updateSettings,
    successMessage: t("settings.updateSuccess"),
    invalidateKeys: [settingsKeys.all],
  });

  const handleChange = (field: keyof SystemSettings, value: string) => {
    const isNumber = typeof settings[field] === "number";
    form.setValue(field, (isNumber ? (value === "" ? NaN : Number(value)) : value) as never);
  };

  return (
    <form
      noValidate
      className="space-y-6"
      onSubmit={(event) => {
        event.preventDefault();
        const data = form.validate();
        if (data) mutation.mutate(data);
      }}
    >
      {TEXT_SECTIONS.map((section) => (
        <Card key={section.key}>
          <CardHeader>
            <CardTitle as="h2">{t(`settings.sections.${section.key}`)}</CardTitle>
            <p className="text-sm text-ink-muted">{t(`settings.hints.${section.key}`)}</p>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            {section.fields.map((field) => {
              const value = form.values[field];
              const isNumber = typeof settings[field] === "number";
              return (
                <TextField
                  key={field}
                  type={isNumber ? "number" : "text"}
                  label={t(`settings.fields.${field}`)}
                  value={Number.isNaN(value) ? "" : value}
                  onChange={(event) => handleChange(field, event.target.value)}
                  error={form.errorOf(field)}
                />
              );
            })}
          </CardContent>
        </Card>
      ))}
      <Button type="submit" isLoading={mutation.isPending}>
        {t("common.save")}
      </Button>
    </form>
  );
};

export const SettingsPage: React.FC = () => {
  const { t } = useTranslation();
  const { data, isError, refetch } = useQuery({ queryKey: settingsKeys.all, queryFn: settingsService.getSettings });

  return (
    <div className="space-y-6">
      <PageHeader title={t("settings.title")} subtitle={t("settings.subtitle")} />
      {isError && <ErrorState onRetry={() => refetch()} />}
      {!isError && !data && <Spinner />}
      {data && <SettingsForm settings={data} />}
    </div>
  );
};
