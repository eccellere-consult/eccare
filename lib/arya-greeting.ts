// What Arya says when she is opened. Kept apart from the UI so the wording is easy to
// review and tune. English plus the five other app languages; a native speaker should review the
// non-English wording.

import { respectfulName } from './speech-languages.ts';

const HONORIFICS = /^(mr|mrs|ms|miss|dr|shri|shree|smt|sri|prof|late)\.?$/i;

/** "Dr. ramesh kumar" → "Ramesh". Arya addresses elders by first name + "ji". */
export function firstNameFor(fullName?: string | null): string | null {
  const parts = (fullName ?? '').trim().split(/\s+/).filter((p) => p && !HONORIFICS.test(p));
  const first = parts[0];
  if (!first) return null;
  return first.charAt(0).toUpperCase() + first.slice(1).toLowerCase();
}

/** Time of day in India, regardless of where the device clock is set. */
export function istPartOfDay(now: Date = new Date()): 'morning' | 'afternoon' | 'evening' {
  const hour = Number(
    new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hour12: false, timeZone: 'Asia/Kolkata' }).format(now),
  ) % 24;
  return hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : 'evening';
}

/** Arya's opening words in each app language. `{name}` is the elder's first name already joined to
 *  the respectful word of that language (respectfulName: "Devaki ji", "Devaki గారూ"), so no line
 *  here can address an elder by a bare name. The greeting drops the name when it is not known. Kept short: these are spoken aloud. */
const WORDS: Record<string, { hello: string; helloName: string; intro: string; back: string; backName: string }> = {
  hi: {
    hello: 'नमस्ते।',
    helloName: 'नमस्ते, {name}।',
    intro: 'मैं आर्या हूँ, ईसी में आपकी देखभाल साथी। मैं आपको परिवार से जुड़े रहने, सेहत का ध्यान रखने और ऐप चलाने में मदद करूँगी। बताइए, मैं आपकी क्या मदद करूँ?',
    back: 'मैं सुन रही हूँ। बताइए, मैं क्या मदद करूँ?',
    backName: 'मैं सुन रही हूँ, {name}। बताइए, मैं क्या मदद करूँ?',
  },
  kn: {
    hello: 'ನಮಸ್ಕಾರ.',
    helloName: 'ನಮಸ್ಕಾರ, {name}.',
    intro: 'ನಾನು ಆರ್ಯ, ಇಸಿಯಲ್ಲಿ ನಿಮ್ಮ ಆರೈಕೆ ಸಂಗಾತಿ. ನಿಮ್ಮ ಕುಟುಂಬದೊಂದಿಗೆ ಸಂಪರ್ಕದಲ್ಲಿರಲು, ಆರೋಗ್ಯ ನೋಡಿಕೊಳ್ಳಲು ಮತ್ತು ಆ್ಯಪ್ ಬಳಸಲು ನಾನು ಸಹಾಯ ಮಾಡುತ್ತೇನೆ. ಹೇಳಿ, ನಾನು ಏನು ಸಹಾಯ ಮಾಡಲಿ?',
    back: 'ನಾನು ಕೇಳುತ್ತಿದ್ದೇನೆ. ಹೇಳಿ, ಏನು ಸಹಾಯ ಬೇಕು?',
    backName: 'ನಾನು ಕೇಳುತ್ತಿದ್ದೇನೆ, {name}. ಹೇಳಿ, ಏನು ಸಹಾಯ ಬೇಕು?',
  },
  ml: {
    hello: 'നമസ്കാരം.',
    helloName: 'നമസ്കാരം, {name}.',
    intro: 'ഞാൻ ആര്യ, ഇസിയിലെ നിങ്ങളുടെ പരിചരണ സഹായി. കുടുംബവുമായി അടുത്തിരിക്കാനും ആരോഗ്യം നോക്കാനും ആപ്പ് ഉപയോഗിക്കാനും ഞാൻ സഹായിക്കാം. പറയൂ, ഞാൻ എന്ത് സഹായിക്കണം?',
    back: 'ഞാൻ കേൾക്കുന്നുണ്ട്. പറയൂ, എന്ത് സഹായം വേണം?',
    backName: 'ഞാൻ കേൾക്കുന്നുണ്ട്, {name}. പറയൂ, എന്ത് സഹായം വേണം?',
  },
  ta: {
    hello: 'வணக்கம்.',
    helloName: 'வணக்கம், {name}.',
    intro: 'நான் ஆர்யா, இசியில் உங்கள் பராமரிப்புத் துணை. குடும்பத்துடன் தொடர்பில் இருக்கவும், உடல்நலத்தைக் கவனிக்கவும், செயலியைப் பயன்படுத்தவும் நான் உதவுவேன். சொல்லுங்கள், நான் என்ன உதவி செய்யட்டும்?',
    back: 'நான் கேட்கிறேன். சொல்லுங்கள், என்ன உதவி வேண்டும்?',
    backName: 'நான் கேட்கிறேன், {name}. சொல்லுங்கள், என்ன உதவி வேண்டும்?',
  },
  te: {
    hello: 'నమస్కారం.',
    helloName: 'నమస్కారం, {name}.',
    intro: 'నేను ఆర్య, ఈసీలో మీ సంరక్షణ తోడు. కుటుంబంతో దగ్గరగా ఉండటానికి, ఆరోగ్యం చూసుకోవడానికి, యాప్ వాడటానికి నేను సహాయం చేస్తాను. చెప్పండి, నేను ఏం సహాయం చేయాలి?',
    back: 'నేను వింటున్నాను. చెప్పండి, ఏం సహాయం కావాలి?',
    backName: 'నేను వింటున్నాను, {name}. చెప్పండి, ఏం సహాయం కావాలి?',
  },
};

/** The formal first-time greeting and introduction. */
export function aryaIntroduction(fullName?: string | null, now?: Date, language?: string | null): string {
  const name = firstNameFor(fullName);
  const words = language ? WORDS[language] : undefined;
  if (words) return `${name ? words.helloName.replace('{name}', respectfulName(name, language)) : words.hello} ${words.intro}`;
  return [
    name ? `Namaste, ${name} ji.` : 'Namaste.',
    `Good ${istPartOfDay(now)}.`,
    'I am Arya, your personal care companion here at EC.',
    'I am here to help you stay close to your family, look after your health, and find your way around the app.',
    'How may I help you today?',
  ].join(' ');
}

/** Shorter welcome when the elder opens Arya again in the same visit. */
export function aryaWelcomeBack(fullName?: string | null, language?: string | null): string {
  const name = firstNameFor(fullName);
  const words = language ? WORDS[language] : undefined;
  if (words) return name ? words.backName.replace('{name}', respectfulName(name, language)) : words.back;
  return name ? `I am listening, ${name} ji. How may I help you?` : 'I am listening. How may I help you?';
}
