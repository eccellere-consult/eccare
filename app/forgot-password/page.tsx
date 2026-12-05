'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { t as translate, type TranslationKey } from '@/lib/i18n/dictionary';
import { useLoginLanguage } from '@/lib/use-login-language';

export default function ForgotPasswordPage() {
  // The language picked on the sign-in page.
  const [uiLanguage] = useLoginLanguage();
  const t = (key: TranslationKey) => translate(key, uiLanguage);
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/v1/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json?.error?.message || t('forgot.failed'));
      }
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : t('forgot.failed'));
    } finally {
      setLoading(false);
    }
  }

  const backLink = (
    <Link href="/login" className="inline-flex min-h-11 items-center justify-center text-center text-sm font-semibold text-primary-600 hover:underline">
      {t('forgot.back')}
    </Link>
  );

  return (
    <main className="flex min-h-screen items-center justify-center bg-bg p-4">
      <div className="w-full max-w-md">
        <div className="mb-6 text-center">
          <h1 className="text-4xl font-black text-primary-600">EC</h1>
          <p className="mt-1 text-text-secondary">{t('login.tagline')}</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>{t('forgot.title')}</CardTitle>
            <CardDescription>{sent ? t('forgot.sentSub') : t('forgot.sub')}</CardDescription>
          </CardHeader>
          <CardContent>
            {sent ? (
              <div className="flex flex-col gap-4">
                <p className="break-words text-sm text-text-secondary">{t('forgot.sentBody').replace('{email}', email)}</p>
                {backLink}
              </div>
            ) : (
              <form onSubmit={submit} className="flex flex-col gap-4">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="email">{t('forgot.email')}</Label>
                  <Input
                    id="email"
                    type="email"
                    autoComplete="username"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                  />
                </div>
                {error && <p role="alert" className="text-sm text-danger-600">{error}</p>}
                <Button type="submit" disabled={loading} size="lg">
                  {loading ? t('forgot.sending') : t('forgot.send')}
                </Button>
                {backLink}
              </form>
            )}
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
