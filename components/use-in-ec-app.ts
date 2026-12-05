'use client';

import { useEffect, useState } from 'react';

/**
 * Is this page being shown inside the EC Android app? (Its web view adds "ECApp/1" to the browser id.)
 * null until the browser has answered, so a screen that must not show a payment inside the app can
 * hold it back until then instead of flashing it.
 *
 * Google Play does not allow a payment for a digital service (such as paid promotion) inside the app,
 * nor a price or a pointer to paying elsewhere. Screens that sell one hide all of that when this is not false.
 */
export function useInEcApp(): boolean | null {
  const [inApp, setInApp] = useState<boolean | null>(null);
  useEffect(() => {
    setInApp(/\bECApp\//.test(navigator.userAgent));
  }, []);
  return inApp;
}
