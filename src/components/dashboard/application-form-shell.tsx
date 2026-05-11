'use client';

import type { FormEvent, KeyboardEvent, ReactNode } from 'react';
import { useRef, useState } from 'react';

type ApplicationFormShellProps = {
  action: (formData: FormData) => void | Promise<void>;
  children: ReactNode;
  className?: string;
};

function shouldBlockEnterSubmit(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) {
    return true;
  }

  const tagName = target.tagName.toLowerCase();
  return tagName !== 'textarea' && tagName !== 'button' && target.getAttribute('data-allow-enter-submit') !== 'true';
}

function getSubmitMode(event: FormEvent<HTMLFormElement>) {
  const nativeEvent = event.nativeEvent as SubmitEvent;
  const submitter = nativeEvent.submitter;

  if (submitter instanceof HTMLButtonElement || submitter instanceof HTMLInputElement) {
    return submitter.value;
  }

  return '';
}

function findMissingRequiredDocument(form: HTMLFormElement) {
  const documentInputs = Array.from(
    form.querySelectorAll<HTMLInputElement>('input[type="file"][data-required-submit-document="true"]'),
  );

  return documentInputs.find((input) => !input.files || input.files.length === 0) ?? null;
}

export function ApplicationFormShell({ action, children, className }: ApplicationFormShellProps) {
  const submittedRef = useRef(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [clientError, setClientError] = useState('');

  const handleKeyDown = (event: KeyboardEvent<HTMLFormElement>) => {
    if (event.key === 'Enter' && !event.altKey && !event.ctrlKey && !event.metaKey && shouldBlockEnterSubmit(event.target)) {
      event.preventDefault();
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    if (submittedRef.current) {
      event.preventDefault();
      return;
    }

    const form = event.currentTarget;
    const submitMode = getSubmitMode(event);

    if (submitMode === 'SUBMIT') {
      const missingRequiredDocument = findMissingRequiredDocument(form);

      if (missingRequiredDocument) {
        event.preventDefault();
        const documentLabel = missingRequiredDocument.dataset.documentLabel || 'required document';
        const message = `Please upload required document: ${documentLabel}.`;

        setClientError(message);
        missingRequiredDocument.setCustomValidity(message);
        missingRequiredDocument.reportValidity();
        missingRequiredDocument.scrollIntoView({ behavior: 'smooth', block: 'center' });
        missingRequiredDocument.focus({ preventScroll: true });

        window.setTimeout(() => {
          missingRequiredDocument.setCustomValidity('');
        }, 0);
        return;
      }
    }

    if (submitMode === 'SUBMIT' && !form.checkValidity()) {
      event.preventDefault();
      setClientError('Please complete the highlighted required fields before submitting.');
      form.reportValidity();
      return;
    }

    setClientError('');
    submittedRef.current = true;
    setIsSubmitting(true);
  };

  return (
    <form
      action={action}
      method="post"
      encType="multipart/form-data"
      className={className}
      data-submitting={isSubmitting ? 'true' : undefined}
      onKeyDown={handleKeyDown}
      onSubmit={handleSubmit}
    >
      {clientError ? (
        <p className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm font-semibold text-red-800">
          {clientError}
        </p>
      ) : null}
      {children}
    </form>
  );
}
