import OpenAI from 'openai';

/**
 * Groq (GroqCloud, the fast-inference service; not xAI's "Grok"). It speaks the same API shape as
 * OpenAI, so the OpenAI client is pointed at Groq's address. Used for four things, all optional and
 * all off until GROQ_API_KEY is set:
 *   - speech to text (first choice when the key is set; OpenAI Whisper stays as the fallback)
 *   - reading a prescription photo   (last fallback, after Anthropic, OpenAI and xAI)
 *   - the shop and listing photo helpers (last fallback, same order)
 *   - Arya's replies and greeting    (fallback when Anthropic cannot be reached)
 *
 * Groq changes its list of models often, so each model name is a setting. If a default below stops
 * working, set the matching variable on the host; no code change is needed:
 *   GROQ_STT_MODEL, GROQ_VISION_MODEL, GROQ_TEXT_MODEL
 */
/** Groq's own address. GROQ_BASE_URL can point it elsewhere (a test stand-in, or a regional address). */
export const groqBaseUrl = () => process.env.GROQ_BASE_URL || 'https://api.groq.com/openai/v1';

export function isGroqConfigured(): boolean {
  return Boolean(process.env.GROQ_API_KEY);
}

/** Built per call, never at import time: the key may not be set yet when the module loads. */
export function groqClient(): OpenAI {
  return new OpenAI({ apiKey: process.env.GROQ_API_KEY, baseURL: groqBaseUrl() });
}

/** Whisper, the full model: the most accurate for Indian languages. "whisper-large-v3-turbo" is faster. */
export const groqSttModel = () => process.env.GROQ_STT_MODEL || 'whisper-large-v3';
/** A model that can look at a picture. */
export const groqVisionModel = () => process.env.GROQ_VISION_MODEL || 'meta-llama/llama-4-scout-17b-16e-instruct';
/** A text model for Arya's replies. */
export const groqTextModel = () => process.env.GROQ_TEXT_MODEL || 'llama-3.3-70b-versatile';
