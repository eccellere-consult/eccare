'use client';

import { useState } from 'react';
import { Phone, Star, UserPlus } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useLanguage } from '@/lib/i18n/language-context';
import { t as translate, type TranslationKey } from '@/lib/i18n/dictionary';

type Category = 'neighbor' | 'friend' | 'serviceProvider' | 'hospital' | 'other';

export interface EmergencyPerson {
  id: string;
  name: string;
  phone: string;
  relationship: string;
}
export interface OtherPerson {
  id: string;
  name: string;
  phone: string;
  category: Category;
  providerType: string | null;
}

/** One row on screen: either an emergency contact (gold star) or an ordinary contact (grey star). */
type Person =
  | { kind: 'emergency'; key: string; id: string; name: string; phone: string; label: string }
  | { kind: 'other'; key: string; id: string; name: string; phone: string; label: string; category: Category };

const KINDS: { id: string; key: TranslationKey; category: Category }[] = [
  { id: 'family', key: 'elder.people.kind.family', category: 'other' },
  { id: 'friend', key: 'elder.people.kind.friend', category: 'friend' },
  { id: 'neighbour', key: 'elder.people.kind.neighbour', category: 'neighbor' },
  { id: 'doctor', key: 'elder.people.kind.doctor', category: 'hospital' },
  { id: 'helper', key: 'elder.people.kind.helper', category: 'serviceProvider' },
  { id: 'other', key: 'elder.people.kind.other', category: 'other' },
];
const CATEGORY_KEY: Record<Category, TranslationKey> = {
  neighbor: 'elder.people.kind.neighbour',
  friend: 'elder.people.kind.friend',
  serviceProvider: 'elder.people.kind.helper',
  hospital: 'elder.people.kind.doctor',
  other: 'elder.people.kind.other',
};

const digits = (phone: string) => phone.replace(/\D/g, '').slice(-10);

async function call(path: string, init?: RequestInit) {
  const res = await fetch(`/api/v1${path}`, { credentials: 'include', ...init, headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) } });
  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.success) throw new Error(json?.error?.message || '');
  return json.data;
}

/**
 * The elder's people, as one list. It replaces the "Emergency" and "All Contacts" tabs, which
 * asked an elder to understand two kinds of contact and two different add forms.
 *
 * Underneath there are still two records: an emergency contact (told when help is asked for) and an
 * ordinary contact. The gold star is the only thing the elder sees of that difference. Turning the
 * star on makes the person an emergency contact; turning it off keeps them in the list as an
 * ordinary contact, so nobody is lost by a tap. Turning it off, and removing someone, ask first in
 * the page itself.
 */
export function PeopleList({
  elderUserId,
  initialEmergency,
  initialOthers,
}: {
  elderUserId: string;
  initialEmergency: EmergencyPerson[];
  initialOthers: OtherPerson[];
}) {
  const lang = useLanguage();
  const t = (key: TranslationKey) => translate(key, lang?.language ?? 'en');

  const [emergency, setEmergency] = useState(initialEmergency);
  const [others, setOthers] = useState(initialOthers);
  const [openKey, setOpenKey] = useState<string | null>(null);
  const [asking, setAsking] = useState<{ key: string; what: 'unstar' | 'remove' } | null>(null);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [error, setError] = useState('');

  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [kind, setKind] = useState('family');
  const [tell, setTell] = useState(true);
  const [saving, setSaving] = useState(false);

  const starredPhones = new Set(emergency.map((e) => digits(e.phone)));
  const people: Person[] = [
    ...emergency.map((e): Person => ({ kind: 'emergency', key: `e-${e.id}`, id: e.id, name: e.name, phone: e.phone, label: e.relationship })),
    // Someone who is in both records is shown once, with the star.
    ...others
      .filter((o) => !starredPhones.has(digits(o.phone)))
      .map((o): Person => ({ kind: 'other', key: `o-${o.id}`, id: o.id, name: o.name, phone: o.phone, label: o.providerType || t(CATEGORY_KEY[o.category]), category: o.category })),
  ];

  async function reload() {
    const [e, o] = await Promise.all([call('/emergency/contacts'), call(`/contacts?elderUserId=${elderUserId}`)]);
    setEmergency(e);
    setOthers(o);
  }

  async function run(key: string, work: () => Promise<void>) {
    setBusyKey(key);
    setError('');
    try {
      await work();
      await reload();
      setAsking(null);
    } catch (err) {
      setError((err instanceof Error && err.message) || t('elder.home.inviteFailed'));
    } finally {
      setBusyKey(null);
    }
  }

  const star = (p: Person) =>
    run(p.key, async () => {
      await call('/emergency/contacts', { method: 'POST', body: JSON.stringify({ name: p.name, phone: p.phone, relationship: p.label }) });
    });

  const unstar = (p: Person) =>
    run(p.key, async () => {
      // Keep them in the list: make sure an ordinary contact exists before the emergency one goes.
      if (!others.some((o) => digits(o.phone) === digits(p.phone))) {
        await call('/contacts', { method: 'POST', body: JSON.stringify({ elderUserId, name: p.name, phone: p.phone, category: 'other', providerType: p.label.slice(0, 60) }) });
      }
      await call(`/emergency/contacts/${p.id}`, { method: 'DELETE' });
    });

  const remove = (p: Person) =>
    run(p.key, async () => {
      if (p.kind === 'emergency') {
        await call(`/emergency/contacts/${p.id}`, { method: 'DELETE' });
        const twin = others.find((o) => digits(o.phone) === digits(p.phone));
        if (twin) await call(`/contacts/${twin.id}`, { method: 'DELETE' });
      } else {
        await call(`/contacts/${p.id}`, { method: 'DELETE' });
      }
      setOpenKey(null);
    });

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (!name.trim() || digits(phone).length < 10) {
      setError(t('elder.contacts.fillAllFields'));
      return;
    }
    const chosen = KINDS.find((k) => k.id === kind) ?? KINDS[0];
    setSaving(true);
    try {
      if (tell) {
        await call('/emergency/contacts', { method: 'POST', body: JSON.stringify({ name: name.trim(), phone: phone.trim(), relationship: t(chosen.key) }) });
      } else {
        await call('/contacts', {
          method: 'POST',
          body: JSON.stringify({ elderUserId, name: name.trim(), phone: phone.trim(), category: chosen.category, ...(chosen.id === 'family' ? { providerType: t(chosen.key) } : {}) }),
        });
      }
      await reload();
      setName('');
      setPhone('');
      setKind('family');
      setTell(true);
      setAdding(false);
    } catch (err) {
      setError((err instanceof Error && err.message) || t('elder.contacts.couldNotAdd'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-text">{t('elder.people.title')}</h1>
      <p className="mt-1 text-lg text-text-secondary">{t('elder.people.sub')}</p>

      <div className="mt-6 flex flex-col gap-3">
        {people.length === 0 && (
          <Card>
            <CardContent className="py-12 text-center text-lg text-text-secondary">{t('elder.contacts.noContacts')}</CardContent>
          </Card>
        )}
        {people.map((p) => {
          const starred = p.kind === 'emergency';
          const busy = busyKey === p.key;
          const ask = asking?.key === p.key ? asking.what : null;
          return (
            <Card key={p.key}>
              <CardContent className="flex flex-col gap-3 py-4">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                  <button
                    type="button"
                    disabled={busy}
                    aria-pressed={starred}
                    aria-label={`${t('elder.people.tellInEmergency')}: ${p.name}`}
                    onClick={() => (starred ? setAsking({ key: p.key, what: 'unstar' }) : star(p))}
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl hover:bg-primary-50 disabled:opacity-50"
                  >
                    <Star className={`h-8 w-8 ${starred ? 'fill-accent-600 text-accent-600' : 'text-border'}`} />
                  </button>
                  <button type="button" onClick={() => setOpenKey(openKey === p.key ? null : p.key)} className="min-w-0 flex-1 basis-40 text-left">
                    <span className="block break-words text-lg font-bold leading-snug text-text">{p.name}</span>
                    <span className="block break-words text-base text-text-secondary">{p.label}</span>
                  </button>
                  <a
                    href={`tel:${p.phone}`}
                    aria-label={`${t('common.call')} ${p.name}`}
                    className="flex h-14 min-w-0 flex-1 basis-full items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-primary-600 px-5 text-lg font-bold text-white hover:bg-primary-900 sm:flex-none sm:basis-auto"
                  >
                    <Phone className="h-6 w-6 shrink-0" />
                    {t('common.call')}
                  </a>
                </div>

                {ask && (
                  <div className="rounded-xl bg-accent-50 p-3" role="alertdialog">
                    <p className="text-lg font-semibold text-accent-900">
                      {t(ask === 'unstar' ? 'elder.people.stopTelling' : 'elder.people.removeAsk').replace('{name}', p.name)}
                    </p>
                    <div className="mt-3 grid grid-cols-2 gap-3">
                      <Button size="lg" variant={ask === 'remove' ? 'danger' : 'primary'} disabled={busy} onClick={() => (ask === 'unstar' ? unstar(p) : remove(p))}>
                        {t('elder.people.yes')}
                      </Button>
                      <Button size="lg" variant="outline" disabled={busy} onClick={() => setAsking(null)}>
                        {t('elder.people.no')}
                      </Button>
                    </div>
                  </div>
                )}

                {openKey === p.key && !ask && (
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
                    <span className="text-lg text-text">{p.phone}</span>
                    <Button variant="outline" className="text-danger-600" onClick={() => setAsking({ key: p.key, what: 'remove' })}>
                      {t('elder.people.remove')}
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      {error && !adding && (
        <p className="mt-4 rounded-xl bg-danger-50 px-4 py-3 font-semibold text-danger-900" role="alert">
          {error}
        </p>
      )}

      {!adding ? (
        <>
          <Button size="lg" variant="outline" className="mt-4 w-full text-primary-600" onClick={() => { setError(''); setAdding(true); }}>
            <UserPlus className="h-6 w-6" />
            {t('elder.people.add')}
          </Button>
          {people.length > 0 && <p className="mt-3 text-center text-sm text-text-secondary">{t('elder.people.tapName')}</p>}
        </>
      ) : (
        <Card className="mt-4">
          <CardContent className="pt-6">
            <form onSubmit={add} className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <Label htmlFor="person-name">{t('elder.contacts.name')}</Label>
                <Input id="person-name" value={name} onChange={(e) => setName(e.target.value)} placeholder={t('elder.contacts.namePlaceholder')} />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="person-phone">{t('elder.contacts.phone')}</Label>
                <Input id="person-phone" type="tel" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder={t('elder.contacts.phonePlaceholder')} />
              </div>
              <div className="flex flex-col gap-2">
                <Label>{t('elder.people.whoTheyAre')}</Label>
                <div className="flex flex-wrap gap-2" role="group" aria-label={t('elder.people.whoTheyAre')}>
                  {KINDS.map((k) => (
                    <button
                      key={k.id}
                      type="button"
                      aria-pressed={kind === k.id}
                      onClick={() => setKind(k.id)}
                      className={`min-h-12 rounded-full border px-4 text-base font-semibold ${kind === k.id ? 'border-primary-600 bg-primary-600 text-white' : 'border-border bg-surface text-text'}`}
                    >
                      {t(k.key)}
                    </button>
                  ))}
                </div>
              </div>
              <label className="flex min-h-12 items-center gap-3 text-lg font-semibold text-text">
                <input type="checkbox" checked={tell} onChange={(e) => setTell(e.target.checked)} className="h-7 w-7 accent-primary-600" />
                <Star className={`h-6 w-6 ${tell ? 'fill-accent-600 text-accent-600' : 'text-border'}`} />
                {t('elder.people.tellInEmergency')}
              </label>
              {error && <p className="font-semibold text-danger-600">{error}</p>}
              <div className="grid grid-cols-2 gap-3">
                <Button type="submit" size="lg" disabled={saving}>
                  {saving ? t('elder.contacts.saving') : t('elder.contacts.save')}
                </Button>
                <Button type="button" size="lg" variant="outline" disabled={saving} onClick={() => { setAdding(false); setError(''); }}>
                  {t('common.cancel')}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
