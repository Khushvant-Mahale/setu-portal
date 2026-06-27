'use client';

import { useEffect } from 'react';

interface GoogleTranslateElement {
  new (
    options: {
      pageLanguage: string;
      includedLanguages: string;
      layout: unknown;
      autoDisplay: boolean;
    },
    elementId: string
  ): void;
  InlineLayout: {
    SIMPLE: unknown;
  };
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

    // 1. Define the Google Translate initialization callback
    win.googleTranslateElementInit = () => {
      if (win.google?.translate?.TranslateElement) {
        new win.google.translate.TranslateElement(
          {
            pageLanguage: 'en',
            includedLanguages: 'mr,hi,en', // Marathi, Hindi, English
            layout: win.google.translate.TranslateElement.InlineLayout.SIMPLE,
            autoDisplay: false,
          },
          'google_translate_element'
        );
      }
    };

    // 2. Dynamically load the Google Translate script if it's not already on the page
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
    <div 
      className="fixed bottom-4 right-4 z-[9999] flex items-center gap-2 rounded-full border border-slate-200 bg-white/95 px-3 py-1.5 shadow-xl transition-all duration-300 hover:shadow-2xl hover:bg-white hover:scale-105 md:bottom-6 md:right-6"
      style={{ contentVisibility: 'auto' }}
    >
      <div className="flex h-7 w-7 items-center justify-center rounded-full bg-blue-600 text-white">
        <svg 
          xmlns="http://www.w3.org/2000/svg" 
          width="14" 
          height="14" 
          viewBox="0 0 24 24" 
          fill="none" 
          stroke="currentColor" 
          strokeWidth="2.5" 
          strokeLinecap="round" 
          strokeLinejoin="round"
        >
          <path d="m5 8 6 6" />
          <path d="m4 14 6-6 2-3" />
          <path d="M2 5h12" />
          <path d="M7 2h1" />
          <path d="m22 22-5-10-5 10" />
          <path d="M14 18h6" />
          <path d="M12 22a7 7 0 0 0-7-7" />
        </svg>
      </div>
      <div id="google_translate_element" className="google-translate-select-wrapper"></div>
    </div>
  );
}
