'use client';

import { useCallback, useEffect, useState } from 'react';
import { buildWaLink } from '@/lib/whatsapp';
import { buildSosMessage, type WhatsAppRecipient } from '@/lib/emergency-notify';

export function getLocation(): Promise<{ lat?: number; lng?: number }> {
  return new Promise((resolve) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) return resolve({});
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => resolve({}),
      { timeout: 5000 },
    );
  });
}

export interface SosResult {
  ok: boolean;
  /** The server's own words when it refused; empty otherwise. */
  error: string;
  /** Family and contacts to message on WhatsApp, with the exact text to send. Includes everyone
   *  whose chat did not open by itself. */
  recipients: WhatsAppRecipient[];
  message: string;
}

/**
 * One way to raise an alert, shared by the help button on every screen, the emergency card and the
 * ambulance and police buttons: record the alert (the server notifies family, contacts and the
 * committee), then open the first person's WhatsApp chat with the emergency message.
 *
 * A browser may refuse to open a chat that was not asked for by a tap a moment ago (the countdown
 * and the location fix both take time). When that happens the person is kept in `recipients`, so
 * they still get a one-tap button; nobody is silently dropped.
 */
export function useSos(language: string) {
  // Fetched up front, not at send time, so a slow network never delays the alert.
  const [template, setTemplate] = useState('This is an emergency, I need help.{{location}}');
  useEffect(() => {
    fetch(`/api/v1/whatsapp-templates?lang=${language}`, { credentials: 'include' })
      .then((r) => r.json())
      .then((j) => {
        if (j.success && j.data.emergency_help) setTemplate(j.data.emergency_help);
      })
      .catch(() => {});
  }, [language]);

  return useCallback(
    async (triggerType: string, at?: { lat?: number; lng?: number }): Promise<SosResult> => {
      const { lat, lng } = at ?? (await getLocation());
      const message = buildSosMessage(template, lat, lng, language);
      try {
        const res = await fetch('/api/v1/emergency/sos', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ triggerType, lat, lng }),
        });
        const json = await res.json().catch(() => null);
        if (!res.ok || !json?.success) return { ok: false, error: json?.error?.message ?? '', recipients: [], message };
        const all: WhatsAppRecipient[] = Array.isArray(json.data?.whatsappRecipients) ? json.data.whatsappRecipients : [];
        let recipients = all;
        if (all.length > 0) {
          let opened: Window | null = null;
          try {
            opened = window.open(buildWaLink(all[0].phone, message), '_blank');
          } catch {
            opened = null;
          }
          if (opened) recipients = all.slice(1);
        }
        return { ok: true, error: '', recipients, message };
      } catch {
        return { ok: false, error: '', recipients: [], message };
      }
    },
    [template, language],
  );
}
