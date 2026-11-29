import { t, type TranslationKey } from './i18n/dictionary.ts';
import { speechLanguage } from './speech-languages.ts';

/**
 * The two short lines the mood card shows under the greeting, in the elder's language: a coming
 * appointment, and a nudge to call a family member. They were written by the server in English only.
 *
 * English keeps its original sentences. In the other languages the wording is a label followed by
 * the name ("Today's appointment: Dr. Latha — Tuesday, 10:30 am"), because a doctor's name or a
 * relationship dropped into the middle of a sentence would need a grammatical ending that depends on
 * the word, and getting that wrong reads worse than a plain label. Pure, so it can be tested.
 */

const RELATIONSHIPS: Record<string, TranslationKey> = {
  daughter: 'companion.rel.daughter',
  son: 'companion.rel.son',
  wife: 'companion.rel.wife',
  husband: 'companion.rel.husband',
  spouse: 'companion.rel.spouse',
  'daughter-in-law': 'companion.rel.daughterInLaw',
  'daughter in law': 'companion.rel.daughterInLaw',
  'son-in-law': 'companion.rel.sonInLaw',
  'son in law': 'companion.rel.sonInLaw',
  grandchild: 'companion.rel.grandchild',
  grandson: 'companion.rel.grandchild',
  granddaughter: 'companion.rel.grandchild',
  brother: 'companion.rel.brother',
  sister: 'companion.rel.sister',
  friend: 'companion.rel.friend',
  neighbour: 'companion.rel.neighbour',
  neighbor: 'companion.rel.neighbour',
};

/** A relationship the family typed ("Daughter"), in the elder's language when it is a common one;
 *  anything else is shown exactly as typed. */
export function relationshipWord(typed: string, language: string): string {
  const key = RELATIONSHIPS[typed.trim().toLowerCase()];
  if (key) return t(key, language);
  return language === 'en' ? typed.trim().toLowerCase() : typed.trim();
}

export function callLine(relationship: string, language: string): string {
  return t('companion.suggest.call', language).replace('{relationship}', relationshipWord(relationship, language));
}

/** "Tuesday, 10:30 am" in India time, written the way the elder's language writes it. */
export function appointmentWhen(at: Date, language: string): string {
  return at.toLocaleString(speechLanguage(language).locale, { timeZone: 'Asia/Kolkata', weekday: 'long', hour: 'numeric', minute: '2-digit' });
}

export function appointmentLine(doctorName: string, at: Date, isToday: boolean, language: string): string {
  return t(isToday ? 'companion.suggest.apptToday' : 'companion.suggest.apptSoon', language)
    .replace('{doctor}', doctorName)
    .replace('{when}', appointmentWhen(at, language));
}
