'use client';

import { useState } from 'react';

type Props = {
  text: string;
  className?: string;
};

export function CopyInviteLinkButton({ text, className }: Props) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => {
        setCopied(false);
      }, 2000);
    } catch {
      // Fallback for clipboard API restrictions
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => {
        setCopied(false);
      }, 2000);
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      className={
        className ??
        `shrink-0 rounded-lg px-4 py-2 text-xs font-bold text-white transition shadow-sm ${
          copied ? 'bg-emerald-600 ring-2 ring-emerald-300' : 'bg-indigo-600 hover:bg-indigo-700'
        }`
      }
    >
      {copied ? '✓ Copied!' : 'Copy'}
    </button>
  );
}
