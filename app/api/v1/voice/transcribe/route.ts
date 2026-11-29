import { NextRequest } from 'next/server';
import OpenAI from 'openai';
import { getAuthUser } from '@/lib/auth';
import { AI_CAPABILITIES, trackAiCall } from '@/lib/aiops';
import { ok, fail } from '@/lib/health-access';
import { groqClient, groqSttModel, isGroqConfigured } from '@/lib/groq';

const MAX_SIZE = 10 * 1024 * 1024; // 10 MB
// Whatever expo-av records on Android (m4a/aac) plus common web fallbacks.
const ALLOWED_TYPES = ['audio/m4a', 'audio/mp4', 'audio/mpeg', 'audio/wav', 'audio/webm', 'audio/x-m4a'];

/** Generic speech-to-text: accepts a short recorded audio clip, returns the
 *  transcribed text for the caller to review/edit before doing anything with it —
 *  this route never writes to any model itself. Pilot consumer is mobile's Health
 *  Notes voice input; the same endpoint is meant to be reused later for real "Speak
 *  to EC" mic input, so it deliberately stays generic (no note/elder-specific
 *  logic here). Two providers can do this: Groq's Whisper (used first when
 *  GROQ_API_KEY is set, because it is much faster) and OpenAI's Whisper (the
 *  fallback, and the only one when there is no Groq key). */
export async function POST(req: NextRequest) {
  const auth = await getAuthUser(req);
  if (!auth) return fail('UNAUTHORIZED', 'Please log in.', 401);

  if (!isGroqConfigured() && !process.env.OPENAI_API_KEY) {
    return fail('NOT_CONFIGURED', 'Voice transcription is not available right now.', 503);
  }

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return fail('VALIDATION', 'Could not read the uploaded audio.');
  }

  const file = formData.get('file') as File | null;
  if (!file) return fail('VALIDATION', 'No audio uploaded.');
  if (!ALLOWED_TYPES.some((t) => file.type.startsWith(t.split('/')[0]))) {
    return fail('VALIDATION', 'Unsupported audio format.');
  }
  if (file.size > MAX_SIZE) return fail('VALIDATION', 'Recording must be under 10 MB (about a few minutes).');

  const bytes = Buffer.from(await file.arrayBuffer());
  const name = file.name || 'recording.m4a';
  // An optional hint from the app (the elder's language, e.g. "ml"): Whisper is more accurate when told.
  const hint = formData.get('language');
  const language = typeof hint === 'string' && /^[a-z]{2}$/.test(hint) ? hint : undefined;

  // Tried in order; the first that answers wins. Each try is reported to the AI Control Tower with
  // technical facts only (no audio, no text). Clients are built per request, not at import time.
  const attempts: { provider: string; model: string; client: () => OpenAI }[] = [];
  if (isGroqConfigured()) attempts.push({ provider: 'groq', model: groqSttModel(), client: groqClient });
  if (process.env.OPENAI_API_KEY) attempts.push({ provider: 'openai', model: 'whisper-1', client: () => new OpenAI({ apiKey: process.env.OPENAI_API_KEY }) });

  let lastError = 'Could not transcribe audio.';
  for (const attempt of attempts) {
    try {
      const audioFile = await OpenAI.toFile(bytes, name);
      const transcription = await trackAiCall(
        { ...AI_CAPABILITIES.speechToText, provider: attempt.provider, model: attempt.model, userId: auth.userId },
        () => attempt.client().audio.transcriptions.create({ file: audioFile, model: attempt.model, ...(language ? { language } : {}) }),
      );
      return ok({ transcript: transcription.text });
    } catch (err) {
      lastError = err instanceof Error ? err.message : lastError;
      console.error(`[voice] transcribe via ${attempt.provider} (${attempt.model}) failed:`, lastError);
    }
  }
  return fail('TRANSCRIPTION_FAILED', lastError, 502);
}
