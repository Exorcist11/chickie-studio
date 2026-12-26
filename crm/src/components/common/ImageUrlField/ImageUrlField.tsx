import React, { useId, useRef, useState } from "react";
import { ImagePlus, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { uploadService } from "../../../services/upload.service";
import { cn } from "../../../lib/cn";
import { Button } from "../../ui/Button";
import "./ImageUrlField.scss";

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_SIZE_BYTES = 5 * 1024 * 1024;

export interface ImageUrlFieldProps {
  label: string;
  value: string[];
  onChange: (urls: string[]) => void;
  maxCount?: number;
  required?: boolean;
  hint?: string;
  error?: string;
  className?: string;
}

/** Tải ảnh lên máy chủ ngay khi chọn và trả về danh sách URL đã lưu. */
export const ImageUrlField: React.FC<ImageUrlFieldProps> = ({
  label,
  value,
  onChange,
  maxCount = 1,
  required,
  hint,
  error,
  className,
}) => {
  const { t } = useTranslation();
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string>();

  const handleSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []).slice(0, maxCount - value.length);
    event.target.value = "";
    if (files.length === 0) return;
    if (files.some((file) => !ALLOWED_TYPES.includes(file.type))) {
      setUploadError(t("upload.fileTypeError"));
      return;
    }
    if (files.some((file) => file.size > MAX_SIZE_BYTES)) {
      setUploadError(t("upload.fileSizeError"));
      return;
    }

    setUploadError(undefined);
    setIsUploading(true);
    try {
      onChange([...value, ...(await uploadService.uploadImages(files))]);
    } catch (uploadFailure) {
      setUploadError(uploadFailure instanceof Error ? uploadFailure.message : t("error.title"));
    } finally {
      setIsUploading(false);
    }
  };

  const message = uploadError ?? error;

  return (
    <div className={cn("crm-image-url-field", className)}>
      <label htmlFor={inputId} className="crm-image-url-field__label">
        {label}
        {required && <span className="text-danger"> *</span>}
      </label>
      <div className="crm-image-url-field__list">
        {value.map((url, index) => (
          <div key={url} className="crm-image-url-field__preview">
            <img src={url} alt={`${label} ${index + 1}`} />
            <button
              type="button"
              aria-label={t("upload.removeImage", { index: index + 1 })}
              onClick={() => onChange(value.filter((item) => item !== url))}
              className="crm-image-url-field__remove"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
        {value.length < maxCount && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            isLoading={isUploading}
            leftIcon={<ImagePlus className="h-4 w-4" />}
            onClick={() => inputRef.current?.click()}
          >
            {t("upload.chooseImage")}
          </Button>
        )}
      </div>
      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept={ALLOWED_TYPES.join(",")}
        multiple={maxCount > 1}
        onChange={handleSelect}
        className="sr-only"
      />
      {hint && !message && <p className="text-xs text-ink-muted">{hint}</p>}
      {message && (
        <p role="alert" className="text-xs text-danger">
          {message}
        </p>
      )}
    </div>
  );
};
