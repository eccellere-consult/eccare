/**
 * What each app language needs for speech: the locale a browser listens and speaks in, the name to
 * give the assistant model, and the Azure neural voice that reads it. One place, so listening,
 * understanding and speaking never disagree about which language is in use. Pure data.
 */
export interface SpeechLanguage {
  /** BCP 47 locale for the browser's speech recognition and speech synthesis. */
  locale: string;
  /** English name, used when telling the assistant model which language to answer in. */
  name: string;
  /** Azure neural voice (a woman's voice, to stay Arya). */
  azureVoice: string;
}

export const SPEECH_LANGUAGES: Record<string, SpeechLanguage> = {
  en: { locale: 'en-IN', name: 'English', azureVoice: 'en-IN-NeerjaNeural' },
  hi: { locale: 'hi-IN', name: 'Hindi', azureVoice: 'hi-IN-SwaraNeural' },
  kn: { locale: 'kn-IN', name: 'Kannada', azureVoice: 'kn-IN-SapnaNeural' },
  ml: { locale: 'ml-IN', name: 'Malayalam', azureVoice: 'ml-IN-SobhanaNeural' },
  ta: { locale: 'ta-IN', name: 'Tamil', azureVoice: 'ta-IN-PallaviNeural' },
  te: { locale: 'te-IN', name: 'Telugu', azureVoice: 'te-IN-ShrutiNeural' },
};

/** Anything unknown falls back to English: speech must never break on an odd language code. */
export function speechLanguage(code?: string | null): SpeechLanguage {
  return SPEECH_LANGUAGES[code ?? 'en'] ?? SPEECH_LANGUAGES.en;
}

/** The line added to the assistant's context so it understands and answers in the elder's language.
 *  Empty for English, which is what the assistant does by default. */
export function replyLanguageInstruction(code?: string | null): string {
  if (!code || code === 'en' || !SPEECH_LANGUAGES[code]) return '';
  const { name } = SPEECH_LANGUAGES[code];
  return [
    `Language: the elder speaks ${name}. They may speak in ${name}, in English, or mix the two; understand all of it.`,
    `Write the "response" value in ${name}, in ${name} script, in simple everyday words an elderly person uses at home.`,
    'Keep everything else exactly as specified and in English: the JSON keys, "intent", "action", the keys inside "actionData", and ISO dates. People\'s names stay as given.',
  ].join(' ');
}
