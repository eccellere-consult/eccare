import en, { type TranslationKey } from './dictionaries/en.ts';
import hi from './dictionaries/hi.ts';
import kn from './dictionaries/kn.ts';
import ml from './dictionaries/ml.ts';
import ta from './dictionaries/ta.ts';
import te from './dictionaries/te.ts';

const DICTIONARIES: Record<string, Record<TranslationKey, string>> = { en, hi, kn, ml, ta, te };

export type { TranslationKey };

/** Looks up `key` in `lang`'s dictionary, falling back to English, then the raw key —
 *  a missing translation should never render blank. */
export function t(key: TranslationKey, lang: string): string {
  return DICTIONARIES[lang]?.[key] ?? en[key] ?? key;
}
