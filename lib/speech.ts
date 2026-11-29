// Web Speech API — browser-native STT/TTS, zero vendor dependency. SpeechRecognition
// works in Chrome/Edge (desktop + Android) and Safari 14.1+, but not in Firefox at
// all. Callers must feature-detect with isSpeechRecognitionSupported() before
// showing any mic UI. The language follows the elder's app language (lib/speech-languages.ts);
// the assistant is told the same language, so what is heard can be understood and answered.

import { speechLanguage } from './speech-languages';

interface SpeechRecognitionResultLike {
  [index: number]: { [index: number]: { transcript: string } };
}

interface SpeechRecognitionEventLike {
  results: SpeechRecognitionResultLike;
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

export interface Recognizer {
  start(): void;
  stop(): void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
}

function getRecognitionCtor(): (new () => Recognizer) | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: new () => Recognizer;
    webkitSpeechRecognition?: new () => Recognizer;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function isSpeechRecognitionSupported(): boolean {
  return getRecognitionCtor() !== null;
}

export function isSpeechSynthesisSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

/** A single-utterance recognizer for the given app language (English if omitted), or null if unsupported. */
export function createRecognizer(language?: string | null): Recognizer | null {
  const Ctor = getRecognitionCtor();
  if (!Ctor) return null;

  const recognizer = new Ctor() as Recognizer & {
    lang?: string;
    continuous?: boolean;
    interimResults?: boolean;
  };
  recognizer.lang = speechLanguage(language).locale;
  recognizer.continuous = false;
  recognizer.interimResults = false;
  return recognizer;
}

export function speak(text: string, language?: string | null): void {
  if (!isSpeechSynthesisSupported() || !text) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = speechLanguage(language).locale;
  window.speechSynthesis.speak(utterance);
}
