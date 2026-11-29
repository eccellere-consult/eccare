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
  /** The respectful word that follows an elder's name when speaking to them, the same for a man
   *  or a woman: "ji", "garu" and their equivalents. Arya never uses a bare first name. */
  honorific: string;
}

export const SPEECH_LANGUAGES: Record<string, SpeechLanguage> = {
  en: { locale: 'en-IN', name: 'English', azureVoice: 'en-IN-NeerjaNeural', honorific: 'ji' },
  hi: { locale: 'hi-IN', name: 'Hindi', azureVoice: 'hi-IN-SwaraNeural', honorific: 'जी' },
  kn: { locale: 'kn-IN', name: 'Kannada', azureVoice: 'kn-IN-SapnaNeural', honorific: 'ಅವರೇ' },
  ml: { locale: 'ml-IN', name: 'Malayalam', azureVoice: 'ml-IN-SobhanaNeural', honorific: 'ജി' },
  ta: { locale: 'ta-IN', name: 'Tamil', azureVoice: 'ta-IN-PallaviNeural', honorific: 'அவர்களே' },
  te: { locale: 'te-IN', name: 'Telugu', azureVoice: 'te-IN-ShrutiNeural', honorific: 'గారూ' },
};

/** Anything unknown falls back to English: speech must never break on an odd language code. */
export function speechLanguage(code?: string | null): SpeechLanguage {
  return SPEECH_LANGUAGES[code ?? 'en'] ?? SPEECH_LANGUAGES.en;
}

/** An elder's name as Arya says it: the name followed by the respectful word of that language.
 *  "Devaki" becomes "Devaki ji", "Devaki గారూ" and so on. The same for men and women. */
export function respectfulName(name: string, code?: string | null): string {
  return `${name} ${speechLanguage(code).honorific}`;
}

/** How the assistant must address the elder, in every language including English. */
export function respectInstruction(code?: string | null): string {
  const { honorific, name } = speechLanguage(code);
  return `Respect: the person is an elder. Whenever you use their name, use the first name followed by the respectful word "${honorific}" (for example "Devaki ${honorific}"), for a man or a woman alike, adjusting its ending only as ${name} grammar requires. Never use the bare name, and always use the respectful, formal form of "you".`;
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

/**
 * The longest Arya may take to say something before she is assumed to be stuck (some browsers never
 * report that speech has ended). It must be generous: cutting her off is far worse than waiting.
 *
 * It used to count words only. English has many short words, so that worked; Malayalam, Tamil,
 * Kannada and Telugu join words together, so the same sentence is half as many "words" but takes as
 * long, or longer, to say. Her introduction in those languages was cut off partway through. The
 * limit now also counts letters, and takes whichever is longer.
 */
export function speakingTimeLimitMs(text: string): number {
  const clean = text.trim();
  if (!clean) return 3500;
  const words = clean.split(/\s+/).length;
  const letters = Array.from(clean.replace(/\s+/g, '')).length;
  return Math.max(words * 520, letters * 160) + 5000;
}
