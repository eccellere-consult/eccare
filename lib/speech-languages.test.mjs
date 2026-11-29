import test from 'node:test';
import assert from 'node:assert/strict';
import { SPEECH_LANGUAGES, speechLanguage, replyLanguageInstruction } from './speech-languages.ts';
import { SUPPORTED_LANGUAGE_CODES } from './i18n/languages.ts';

test('every app language has a locale, a name and a voice', () => {
  for (const code of SUPPORTED_LANGUAGE_CODES) {
    const l = SPEECH_LANGUAGES[code];
    assert.ok(l, `missing ${code}`);
    assert.match(l.locale, new RegExp(`^${code}-IN$`));
    assert.match(l.azureVoice, new RegExp(`^${code}-IN-\\w+Neural$`));
    assert.ok(l.name.length > 2);
  }
});

test('an unknown or missing language falls back to English', () => {
  assert.equal(speechLanguage('xx').locale, 'en-IN');
  assert.equal(speechLanguage(null).locale, 'en-IN');
  assert.equal(speechLanguage(undefined).azureVoice, 'en-IN-NeerjaNeural');
});

test('English needs no instruction; other languages ask for the reply in that script', () => {
  assert.equal(replyLanguageInstruction('en'), '');
  assert.equal(replyLanguageInstruction('xx'), '');
  const ml = replyLanguageInstruction('ml');
  assert.match(ml, /Malayalam script/);
  assert.match(ml, /"action"/);
});

test('an elder is never addressed by a bare name, in any language', async () => {
  const { respectfulName, respectInstruction } = await import('./speech-languages.ts');
  const { aryaIntroduction, aryaWelcomeBack } = await import('./arya-greeting.ts');
  assert.equal(respectfulName('Devaki', 'en'), 'Devaki ji');
  assert.equal(respectfulName('Raghavan', 'te'), 'Raghavan గారూ');
  for (const code of SUPPORTED_LANGUAGE_CODES) {
    const word = SPEECH_LANGUAGES[code].honorific;
    assert.ok(word.length > 0, `no respectful word for ${code}`);
    // the same for a woman's and a man's name
    for (const person of ['Devaki Nair', 'Mr. Raghavan Pillai']) {
      const first = person.includes('Devaki') ? 'Devaki' : 'Raghavan';
      for (const line of [aryaIntroduction(person, undefined, code), aryaWelcomeBack(person, code)]) {
        assert.ok(line.includes(`${first} ${word}`), `${code}: "${line.slice(0, 50)}" does not say "${first} ${word}"`);
      }
    }
    assert.ok(respectInstruction(code).includes(`"${word}"`));
  }
});

test('Arya is given enough time to finish her introduction in every language', async () => {
  const { speakingTimeLimitMs } = await import('./speech-languages.ts');
  const { aryaIntroduction } = await import('./arya-greeting.ts');
  for (const code of SUPPORTED_LANGUAGE_CODES) {
    const intro = aryaIntroduction('Devaki Nair', undefined, code);
    const limit = speakingTimeLimitMs(intro);
    // at least 25 seconds: the old limit gave Malayalam 14 and cut her off
    assert.ok(limit >= 25_000, `${code}: only ${limit} ms for ${intro.length} letters`);
  }
  assert.equal(speakingTimeLimitMs(''), 3500);
});
