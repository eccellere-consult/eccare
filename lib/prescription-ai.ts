import { groqClient, groqVisionModel, isGroqConfigured } from '@/lib/groq';
import Anthropic from '@anthropic-ai/sdk';
import OpenAI from 'openai';
import { AI_CAPABILITIES, anthropicUsage, openAiUsage, trackAiCall, type AiCallHandle } from '@/lib/aiops';

export interface ExtractedMedication {
  name: string;
  dosage: string;
  frequency: string;
  timeSlots: string[];
  instructions: string | null;
  duration: string | null;
  durationDays: number | null;
}

export interface PrescriptionExtraction {
  doctorName: string | null;
  hospitalName: string | null;
  prescriptionDate: string | null;
  medications: ExtractedMedication[];
  notes: string | null;
  nextVisitDate: string | null;
}

// Today's date is injected so the model can resolve relative follow-ups (e.g. "review after 2 weeks") to an absolute date.
function buildExtractionPrompt(today: string): string {
  return `You are a medical prescription reader for an elder care platform. Extract structured medication data from this prescription image. Today's date is ${today}.

Return ONLY a valid JSON object with this exact shape:
{
  "doctorName": "Dr. Name" or null,
  "hospitalName": "Hospital/Clinic name" or null,
  "prescriptionDate": "YYYY-MM-DD" or null,
  "medications": [
    {
      "name": "Medicine name (generic or brand)",
      "dosage": "e.g. 500mg, 10ml",
      "frequency": "e.g. Once daily, Twice daily, Three times daily",
      "timeSlots": ["08:00", "20:00"],
      "instructions": "e.g. After meals, Before bed" or null,
      "duration": "e.g. 30 days, 2 weeks" or null,
      "durationDays": 30 or null
    }
  ],
  "notes": "Any other relevant notes from the prescription" or null,
  "nextVisitDate": "YYYY-MM-DD" or null
}

Rules:
- timeSlots must be in 24-hour "HH:MM" format
- For "once daily" use ["08:00"], "twice daily" use ["08:00", "20:00"], "three times daily" use ["08:00", "14:00", "20:00"]
- If a time is specified (e.g. "at bedtime"), use the appropriate time like ["21:00"]
- Indian prescriptions very commonly write dosage as a shorthand code instead of
  words — a sequence of 1s and 0s (with dashes, spaces, or slashes between them)
  meaning morning-afternoon-evening-night, where 1 = take a dose then and 0 = skip.
  Recognize this pattern (e.g. "1-0-1", "1 0 0 1", "1-1-1", "0-0-1") and convert it to
  timeSlots using ["08:00" morning, "14:00" afternoon, "18:00" evening, "22:00" night]
  for whichever positions are 1. A 3-digit code (no afternoon slot) means
  morning-evening-night — map positions to morning/evening/night in that case, not
  morning/afternoon/evening. If you're not confident it's this shorthand rather than
  some other number (e.g. a dosage strength), don't force-fit it — use the descriptive
  frequency rules above instead.
- duration is the free-text course length as written (e.g. "5 days", "2 weeks", "1
  month"). durationDays is the same thing converted to a plain integer number of days
  (treat a week as 7 days, a month as 30 days) — null if no duration is mentioned or
  it reads as an ongoing/indefinite prescription (e.g. for a chronic condition like
  blood pressure or diabetes, which normally has no end date).
- If the image is not a prescription or is unreadable, return: {"doctorName":null,"hospitalName":null,"prescriptionDate":null,"medications":[],"notes":"Could not read prescription. Please upload a clearer image.","nextVisitDate":null}
- Extract ALL medications listed, do not skip any
- Be accurate with dosage and frequency — these affect patient safety
- If the prescription mentions a follow-up/review/next visit (e.g. "review after 2 weeks", "come back on 15/09"), resolve it to an absolute "YYYY-MM-DD" date using today's date and put it in nextVisitDate. If no follow-up is mentioned, use null`;
}

const FALLBACK_RESULT: PrescriptionExtraction = {
  doctorName: null,
  hospitalName: null,
  prescriptionDate: null,
  medications: [],
  notes: 'AI could not parse the prescription. Please try a clearer photo.',
  nextVisitDate: null,
};

function parseExtraction(text: string): PrescriptionExtraction {
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) return { ...FALLBACK_RESULT };

  try {
    const parsed = JSON.parse(jsonMatch[0]) as PrescriptionExtraction;
    if (!Array.isArray(parsed.medications)) parsed.medications = [];
    if (parsed.nextVisitDate === undefined) parsed.nextVisitDate = null;
    for (const med of parsed.medications) {
      if (med.durationDays === undefined) med.durationDays = null;
      if (med.duration === undefined) med.duration = null;
    }
    return parsed;
  } catch {
    return { ...FALLBACK_RESULT, notes: 'AI returned invalid data. Please try again.' };
  }
}

type MediaType = 'image/jpeg' | 'image/png' | 'image/webp' | 'image/gif';

async function extractWithAnthropic(
  imageBase64: string,
  mediaType: MediaType,
  call?: AiCallHandle,
): Promise<PrescriptionExtraction> {
  const client = new Anthropic();
  const message = await client.messages.create({
    model: 'claude-sonnet-5',
    // Sonnet 5 runs adaptive thinking by default, and max_tokens caps
    // thinking + response text combined — the old 2048 budget could get
    // partly consumed by thinking before the extraction JSON is complete.
    // Left at default effort (not lowered, unlike quote-ai.ts) since
    // medication accuracy matters more here than speed.
    max_tokens: 4096,
    messages: [
      {
        role: 'user',
        content: [
          { type: 'image', source: { type: 'base64', media_type: mediaType, data: imageBase64 } },
          { type: 'text', text: buildExtractionPrompt(new Date().toISOString().split('T')[0]) },
        ],
      },
    ],
  });
  call?.setUsage(anthropicUsage(message)); // technical numbers only, for the AI Control Tower
  // Sonnet 5 runs adaptive thinking by default, which puts a thinking block
  // before the text block — content[0] is not reliably the text block.
  const textBlock = message.content.find((block) => block.type === 'text');
  const text = textBlock?.type === 'text' ? textBlock.text : '';
  return parseExtraction(text);
}

async function extractWithOpenAI(
  imageBase64: string,
  mediaType: MediaType,
  call?: AiCallHandle,
): Promise<PrescriptionExtraction> {
  const client = new OpenAI();
  const dataUrl = `data:${mediaType};base64,${imageBase64}`;
  const response = await client.chat.completions.create({
    model: 'gpt-4o',
    max_tokens: 2048,
    messages: [
      {
        role: 'user',
        content: [
          { type: 'image_url', image_url: { url: dataUrl, detail: 'high' } },
          { type: 'text', text: buildExtractionPrompt(new Date().toISOString().split('T')[0]) },
        ],
      },
    ],
  });
  call?.setUsage(openAiUsage(response)); // technical numbers only, for the AI Control Tower
  const text = response.choices[0]?.message?.content ?? '';
  return parseExtraction(text);
}

async function extractWithGrok(
  imageBase64: string,
  mediaType: MediaType,
  call?: AiCallHandle,
): Promise<PrescriptionExtraction> {
  const client = new OpenAI({
    apiKey: process.env.XAI_API_KEY,
    baseURL: 'https://api.x.ai/v1',
  });
  const dataUrl = `data:${mediaType};base64,${imageBase64}`;
  const response = await client.chat.completions.create({
    // grok-2-vision-1212 was retired; xAI's current multimodal flagship is
    // grok-4.5 (as of 2026-08) — verify this is still current if it starts
    // 400ing again, xAI's model names churn faster than Anthropic's.
    model: 'grok-4.5',
    max_tokens: 2048,
    messages: [
      {
        role: 'user',
        content: [
          { type: 'image_url', image_url: { url: dataUrl, detail: 'high' } },
          { type: 'text', text: buildExtractionPrompt(new Date().toISOString().split('T')[0]) },
        ],
      },
    ],
  });
  call?.setUsage(openAiUsage(response)); // technical numbers only, for the AI Control Tower
  const text = response.choices[0]?.message?.content ?? '';
  return parseExtraction(text);
}

async function extractWithGroq(
  imageBase64: string,
  mediaType: MediaType,
  call?: AiCallHandle,
): Promise<PrescriptionExtraction> {
  const dataUrl = `data:${mediaType};base64,${imageBase64}`;
  const response = await groqClient().chat.completions.create({
    model: groqVisionModel(),
    max_tokens: 2048,
    messages: [
      {
        role: 'user',
        content: [
          { type: 'image_url', image_url: { url: dataUrl } },
          { type: 'text', text: buildExtractionPrompt(new Date().toISOString().split('T')[0]) },
        ],
      },
    ],
  });
  call?.setUsage(openAiUsage(response)); // technical numbers only, for the AI Control Tower
  const text = response.choices[0]?.message?.content ?? '';
  return parseExtraction(text);
}

type Provider = {
  name: string;
  /** How this provider and model are named in the AI Control Tower. */
  report: { provider: string; model: string };
  available: () => boolean;
  extract: (b64: string, mt: MediaType, call: AiCallHandle) => Promise<PrescriptionExtraction>;
};

const PROVIDERS: Provider[] = [
  { name: 'anthropic', report: { provider: 'anthropic', model: 'claude-sonnet-5' }, available: () => !!process.env.ANTHROPIC_API_KEY, extract: extractWithAnthropic },
  { name: 'openai', report: { provider: 'openai', model: 'gpt-4o' }, available: () => !!process.env.OPENAI_API_KEY, extract: extractWithOpenAI },
  { name: 'grok', report: { provider: 'xai', model: 'grok-4.5' }, available: () => !!process.env.XAI_API_KEY, extract: extractWithGrok },
  // Last on purpose. A misread medicine or dose is a safety matter, and the three above are the ones
  // this reading has been tried with; Groq is here so a reading is still possible when they are all
  // unavailable. The person confirms every medicine before anything is saved, whichever one read it.
  { name: 'groq', report: { provider: 'groq', model: groqVisionModel() }, available: isGroqConfigured, extract: extractWithGroq },
];

// The website host cuts a request off after about a minute and then shows a blank 500, so
// the AI reading gets a hard time budget: each provider is cut off at PER_PROVIDER_MS, and no
// new provider is started once TOTAL_BUDGET_MS has been used. A slow or failing AI then
// ends as "please add the medicines manually" instead of a server error.
const PER_PROVIDER_MS = 35_000;
const TOTAL_BUDGET_MS = 50_000;

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout>;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`${label} took too long`)), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

export async function extractPrescription(
  imageBase64: string,
  mediaType: MediaType,
  /** Only used to count AI calls per person in the Control Tower (hashed there); never sent as is. */
  userId?: string | number,
): Promise<PrescriptionExtraction & { provider?: string }> {
  const errors: string[] = [];
  const startedAt = Date.now();

  for (const provider of PROVIDERS) {
    if (!provider.available()) continue;
    const remaining = TOTAL_BUDGET_MS - (Date.now() - startedAt);
    if (remaining < 5_000) {
      errors.push(`${provider.name}: skipped, out of time`);
      continue;
    }
    try {
      // The report wraps the time limit too, so a call the app gave up on is reported as a timeout.
      const result = await trackAiCall(
        { ...AI_CAPABILITIES.prescriptionReading, ...provider.report, userId },
        (call) => withTimeout(provider.extract(imageBase64, mediaType, call), Math.min(PER_PROVIDER_MS, remaining), provider.name),
      );
      return { ...result, provider: provider.name };
    } catch (err) {
      errors.push(`${provider.name}: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  if (errors.length > 0) {
    return {
      ...FALLBACK_RESULT,
      notes: `AI extraction failed across all providers. Errors: ${errors.join('; ')}. Please add medications manually.`,
    };
  }

  return {
    ...FALLBACK_RESULT,
    notes: 'No AI provider configured. Please add medications manually.',
  };
}

export function isConfigured(): boolean {
  return PROVIDERS.some((p) => p.available());
}

export function configuredProviders(): string[] {
  return PROVIDERS.filter((p) => p.available()).map((p) => p.name);
}
