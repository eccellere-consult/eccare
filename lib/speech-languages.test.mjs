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
