'use client';

import { useEffect, useState } from 'react';

const LOGIN_LANGUAGE_STORAGE_KEY = 'ec-login-language';

/** No account (and thus no stored `language`) exists yet on the signed-out screens, so they
 *  can't use the elder LanguageProvider (lib/i18n/language-context.tsx), which is seeded from a
 *  server-loaded user. This is a standalone, localStorage-backed pick instead — best-effort,
 *  same defensive try/catch-and-ignore style used elsewhere for browser-only reads. */
export function useLoginLanguage() {
  const [uiLanguage, setUiLanguageState] = useState('en');

  useEffect(() => {
    try {
      const stored = localStorage.getItem(LOGIN_LANGUAGE_STORAGE_KEY);
      if (stored) setUiLanguageState(stored);
    } catch {
      // Private browsing / blocked storage — just stay on English.
    }
  }, []);

  function setUiLanguage(lang: string) {
    setUiLanguageState(lang);
    try {
      localStorage.setItem(LOGIN_LANGUAGE_STORAGE_KEY, lang);
    } catch {
      // Best-effort — the pick still applies for this page view either way.
    }
  }

  return [uiLanguage, setUiLanguage] as const;
}
