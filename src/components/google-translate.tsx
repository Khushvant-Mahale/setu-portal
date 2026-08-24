'use client';

import { useEffect } from 'react';

interface GoogleTranslateElement {
  new (
    options: {
      pageLanguage: string;
      includedLanguages: string;
      autoDisplay: boolean;
    },
    elementId: string
  ): void;
}

interface WindowWithGoogleTranslate extends Window {
  googleTranslateElementInit?: () => void;
  google?: {
    translate: {
      TranslateElement: GoogleTranslateElement;
    };
  };
}

export function GoogleTranslate() {
  useEffect(() => {
    const win = window as unknown as WindowWithGoogleTranslate;

    win.googleTranslateElementInit = () => {
      if (win.google?.translate?.TranslateElement) {
        new win.google.translate.TranslateElement(
          {
            pageLanguage: 'en',
            includedLanguages: 'en,mr,hi',
            autoDisplay: false,
          },
          'google_translate_element'
        );
      }
    };

    const SCRIPT_ID = 'google-translate-element-script';
    if (!document.getElementById(SCRIPT_ID)) {
      const script = document.createElement('script');
      script.id = SCRIPT_ID;
      script.src = '//translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';
      script.async = true;
      document.body.appendChild(script);
    }
  }, []);

  return (
    <div id="google_translate_element" style={{ display: 'none' }} className="hidden" />
  );
}
