'use client';

import { MAX_UPLOAD_SIZE_MB } from '@/lib/upload-constants';

type DocumentFileInputProps = {
  name: string;
  multiple: boolean;
  accept: string;
  className: string;
  maxSizeMB?: number;
  requiredForSubmit?: boolean;
  documentLabel?: string;
};

export function DocumentFileInput({
  name,
  multiple,
  accept,
  className,
  maxSizeMB = MAX_UPLOAD_SIZE_MB,
  requiredForSubmit = false,
  documentLabel,
}: DocumentFileInputProps) {
  return (
    <input
      type="file"
      name={name}
      multiple={multiple}
      accept={accept}
      className={className}
      data-required-submit-document={requiredForSubmit ? 'true' : undefined}
      data-document-label={documentLabel}
      onChangeCapture={(e) => {
        const input = e.currentTarget;
        const files = input.files;
        if (!files) {
          return;
        }

        const maxSizeBytes = maxSizeMB * 1024 * 1024;
        for (const file of files) {
          if (file.size > maxSizeBytes) {
            alert(`File "${file.name}" is too large (${(file.size / (1024 * 1024)).toFixed(2)}MB). Maximum allowed size is ${maxSizeMB}MB.`);
            input.value = '';
            return;
          }
        }
      }}
    />
  );
}
