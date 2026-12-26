import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ZodType, ZodTypeDef } from "zod";

/**
 * State form nhỏ gọn với Zod. Message trong schema là key i18n.
 */
export const useZodForm = <TValues extends object, TOutput>(
  schema: ZodType<TOutput, ZodTypeDef, unknown>,
  initialValues: TValues
) => {
  const { t } = useTranslation();
  const [values, setValues] = useState(initialValues);
  const [errorKeys, setErrorKeys] = useState<Partial<Record<string, string>>>({});

  const setValue = <K extends keyof TValues>(key: K, value: TValues[K]) => {
    setValues((current) => ({ ...current, [key]: value }));
    setErrorKeys((current) => ({ ...current, [key as string]: undefined }));
  };

  const validate = (): TOutput | null => {
    const result = schema.safeParse(values);
    if (result.success) {
      setErrorKeys({});
      return result.data;
    }
    const nextErrors: Record<string, string> = {};
    result.error.issues.forEach((issue) => {
      const field = String(issue.path[0]);
      nextErrors[field] = nextErrors[field] ?? issue.message;
    });
    setErrorKeys(nextErrors);
    return null;
  };

  const errorOf = (key: keyof TValues): string | undefined => {
    const errorKey = errorKeys[key as string];
    return errorKey ? t(errorKey) : undefined;
  };

  return { values, setValue, setValues, validate, errorOf };
};
