'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { TourButton } from '@/components/tour/TourButton';
import { isValidEmail, isValidPhone, EMAIL_FORMAT_MESSAGE, PHONE_FORMAT_MESSAGE } from '@/lib/validation';
import { SUPPORTED_LANGUAGES } from '@/lib/i18n/languages';
import { DateOfBirthField } from '@/components/dob-field';
import { checkDateOfBirth, ELDER_AGE, DOB_ERROR_MESSAGES } from '@/lib/age';

const RELATIONSHIPS = ['Daughter', 'Son', 'Daughter-in-law', 'Son-in-law', 'Spouse', 'Grandchild'];

export default function InviteElderPage() {
  const router = useRouter();
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [dob, setDob] = useState('');
  const [relationship, setRelationship] = useState('');
  // "Other" opens a box to type a relationship that is not one of the buttons.
  const [otherRelationship, setOtherRelationship] = useState(false);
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
      setTimeout(() => router.push('/family'), 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send invite.');
    } finally {
      setLoading(false);
    }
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
              <Label>You are their</Label>
              <div className="flex flex-wrap gap-2" role="group" aria-label="Your relationship to them">
                {RELATIONSHIPS.map((r) => (
                  <button
                    key={r}
                    type="button"
                    aria-pressed={!otherRelationship && relationship === r}
                    onClick={() => { setOtherRelationship(false); setRelationship(r); }}
                    className={`min-h-11 rounded-full border px-4 text-base font-semibold ${
                      !otherRelationship && relationship === r ? 'border-primary-600 bg-primary-600 text-white' : 'border-border bg-surface text-text'
                    }`}
                  >
                    {r}
                  </button>
                ))}
                <button
                  type="button"
                  aria-pressed={otherRelationship}
                  onClick={() => { setOtherRelationship(true); setRelationship(''); }}
                  className={`min-h-11 rounded-full border px-4 text-base font-semibold ${
                    otherRelationship ? 'border-primary-600 bg-primary-600 text-white' : 'border-border bg-surface text-text'
                  }`}
                >
                  Other
                </button>
              </div>
              {otherRelationship && (
                <Input
                  id="relationship"
                  aria-label="Your relationship to them"
                  value={relationship}
                  onChange={(e) => setRelationship(e.target.value)}
                  placeholder="Type your relationship, for example Niece"
                />
              )}
            </div>

            {/* Not needed to send the invite; kept out of the way until wanted. */}
            <details className="rounded-xl border border-border p-3">
              <summary className="min-h-11 cursor-pointer py-2 font-semibold text-text">More options: email and language</summary>
              <div className="mt-3 flex flex-col gap-4">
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
                Only needed if they will sign in with email, not their phone number.
              </p>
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

              </div>
            </details>

            {error && <p className="text-sm text-danger-600">{error}</p>}
            {success && <p className="text-sm text-success-600">Invite sent — redirecting...</p>}

            <Button type="submit" disabled={loading} size="lg">
              {loading ? 'Sending...' : 'Send Invite'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
