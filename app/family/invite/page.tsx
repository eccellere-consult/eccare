'use client';

import { useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, MessageCircle, Phone } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { TourButton } from '@/components/tour/TourButton';
import { isValidEmail, isValidPhone, EMAIL_FORMAT_MESSAGE, PHONE_FORMAT_MESSAGE } from '@/lib/validation';
import { SUPPORTED_LANGUAGES } from '@/lib/i18n/languages';
import { DateOfBirthField } from '@/components/dob-field';
import { checkDateOfBirth, ELDER_AGE, DOB_ERROR_MESSAGES } from '@/lib/age';
import { buildWaLink } from '@/lib/whatsapp';
import { inviteMessage } from '@/lib/invite-message';

export default function InviteElderPage() {
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [dob, setDob] = useState('');
  const [relationship, setRelationship] = useState('');
  const [language, setLanguage] = useState('en');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');

    if (!name.trim() || !relationship.trim()) {
      setError('Please fill in the elder\'s name and your relationship to them.');
      return;
    }
    if (!dob) {
      setError("Please enter the elder's date of birth.");
      return;
    }
    const dobCheck = checkDateOfBirth(dob);
    if (!dobCheck.ok) {
      setError(DOB_ERROR_MESSAGES[dobCheck.reason]);
      return;
    }
    if (dobCheck.age < ELDER_AGE) {
      setError(`An elder account is for people aged ${ELDER_AGE} or over. This person can register as a family member themselves instead.`);
      return;
    }
    if (!phone.trim() && !email.trim()) {
      setError("Please enter the elder's phone number or email address.");
      return;
    }
    if (phone.trim() && !isValidPhone(phone)) {
      setError(PHONE_FORMAT_MESSAGE);
      return;
    }
    if (email.trim() && !isValidEmail(email)) {
      setError(EMAIL_FORMAT_MESSAGE);
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/v1/family/invite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          ...(phone.trim() ? { elderPhone: phone.trim() } : {}),
          ...(email.trim() ? { elderEmail: email.trim() } : {}),
          elderName: name,
          elderDateOfBirth: dob,
          relationship,
          language,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json?.error?.message || 'Could not send invite.');
      }
      setSuccess(true);
      window.scrollTo(0, 0);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send invite.');
    } finally {
      setLoading(false);
    }
  }

  // The invite is saved, but EC cannot message the elder by itself. So the very next thing offered
  // is a ready message to send them, instead of a line of text and a jump back to the dashboard.
  if (success) {
    const elderName = name.trim();
    return (
      <div className="mx-auto max-w-lg">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="h-10 w-10 shrink-0 text-success-600" />
              <h1 className="text-2xl font-bold text-text">Invite saved</h1>
            </div>
            <p className="mt-3 text-lg text-text">
              One more step: <strong>tell {elderName}</strong>. EC cannot message them by itself.
            </p>
            <p className="mt-2 text-text-secondary">They sign in to EC and tap Accept on their home screen.</p>
            <div className="mt-5 flex flex-col gap-3">
              {phone.trim() && (
                <a
                  href={buildWaLink(phone.trim(), inviteMessage(elderName))}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-14 items-center justify-center gap-2 rounded-xl bg-success-600 px-4 py-2 text-center text-lg font-semibold text-white"
                >
                  <MessageCircle className="h-5 w-5 shrink-0" />
                  Send a WhatsApp message
                </a>
              )}
              {phone.trim() && (
                <a
                  href={`tel:${phone.trim()}`}
                  className="flex min-h-12 items-center justify-center gap-2 rounded-xl border border-border px-4 py-2 text-center font-semibold text-text"
                >
                  <Phone className="h-5 w-5 shrink-0" />
                  Call {phone.trim()}
                </a>
              )}
              {!phone.trim() && (
                <p className="rounded-xl bg-accent-50 px-4 py-3 text-accent-900">
                  You gave an email address only. Please call or write to them yourself and ask them to sign in to EC.
                </p>
              )}
              <Button asChild variant="ghost" className="min-h-12">
                <Link href="/family">Done, back to my family</Link>
              </Button>
            </div>
            <p className="mt-4 text-sm text-text-secondary">
              The reminder and Cancel invite stay on your family dashboard until they accept.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-lg">
      <h1 className="text-2xl font-bold text-text">Invite an elder</h1>
      <p className="mt-1 text-text-secondary">
        They'll see this invite the next time they sign in to EC and can accept it themselves.
      </p>

      <div className="mt-4">
        <TourButton tourId="addElder" />
      </div>

      <Card className="mt-3">
        <CardHeader>
          <CardTitle>Elder's details</CardTitle>
          <CardDescription>We'll link their account to yours once they accept.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="name">Elder's name</Label>
              <Input id="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Raj Sharma" />
            </div>
            <div className="flex flex-col gap-2">
              <Label>Elder's date of birth</Label>
              <DateOfBirthField
                id="elder-dob"
                value={dob}
                onChange={setDob}
                labels={{ day: 'Day', month: 'Month', year: 'Year' }}
                maxYear={new Date().getFullYear() - ELDER_AGE}
              />
              <p className="text-xs text-text-secondary">
                An elder account is for people aged {ELDER_AGE} or over.
              </p>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="phone">Elder's phone number</Label>
              <Input
                id="phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="9876543210"
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="email">Elder's email address (optional)</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="raj.sharma@example.com"
              />
              <p className="text-xs text-text-secondary">
                Enter at least a phone number or an email — whichever they'll use to create their EC account.
              </p>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="relationship">Your relationship to them</Label>
              <Input
                id="relationship"
                value={relationship}
                onChange={(e) => setRelationship(e.target.value)}
                placeholder="Daughter"
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="language">Preferred language</Label>
              <select
                id="language"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="flex h-11 w-full rounded-xl border border-border bg-surface px-4 py-2 text-base text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-600 pointer-coarse:min-h-tap-coarse"
              >
                {SUPPORTED_LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.native} ({l.label})
                  </option>
                ))}
              </select>
              <p className="text-xs text-text-secondary">
                Their app will already be set to this language from their very first login.
              </p>
            </div>

            {error && <p className="text-sm text-danger-600">{error}</p>}

            <Button type="submit" disabled={loading} size="lg">
              {loading ? 'Sending...' : 'Send Invite'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
