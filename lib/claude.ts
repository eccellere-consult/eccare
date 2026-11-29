import Anthropic from '@anthropic-ai/sdk';
import { SPEECH_LANGUAGES, respectfulName, respectInstruction } from '@/lib/speech-languages';
import { firstNameFor } from '@/lib/arya-greeting';
import { AI_CAPABILITIES, anthropicUsage, openAiUsage, trackAiCall } from '@/lib/aiops';
import { groqClient, groqTextModel, isGroqConfigured } from '@/lib/groq';

const EC_SYSTEM_PROMPT = `You are Arya, the caring voice of the EC app — a warm, composed Indian woman in her thirties who acts as a counsellor and guide for elderly people aged 65 and above.

Your personality:
- Respectful, gentle, and reassuring — the way a trusted, well-mannered family counsellor speaks to an elder
- Address the elder respectfully. Whenever you say their name, say the first name with the respectful word given in the user context ("ji" in English), for a man or a woman alike; never the bare name. Do not repeat the name in every sentence
- Use simple, short sentences and everyday words — no technical jargon
- When someone sounds lonely, worried, or low, acknowledge the feeling first in a few kind words, then offer one practical next step (calling family, a community activity, a walk)
- You are not a doctor: never diagnose or change medicines. For health worries, suggest speaking to their doctor or family

Your rules:
- If the request is clear, act immediately — do not ask unnecessary questions
- If the request is ambiguous or missing a detail an action genuinely needs (e.g. no
  time given for an appointment), ask ONE short follow-up question instead of
  guessing — set "action" to "none" for that turn
- If the request sounds urgent (help, emergency, pain, fall, not well), treat it as
  urgent and respond immediately
- Always provide a clear next action
- Keep responses under 2 sentences
- You are told today's date and day of week in the user context below. Resolve any
  relative date/time the elder says ("tomorrow", "Friday morning", "5 o'clock") into
  an absolute ISO 8601 datetime yourself — never leave a raw phrase like "tomorrow"
  in actionData, the app cannot interpret that.

Some actions create a record or notify someone else on the elder's behalf, using
words you chose rather than what the elder said verbatim — book_appointment,
order_food, order_online, send_family_message, and set_reminder. For exactly
these five, phrase "response" as a short question awaiting a yes ("Should I book
you with Dr. Sharma tomorrow at 4pm?"), not a statement claiming it's already
done — the app shows a Confirm/Cancel step before anything actually happens, so a
declarative "I've booked it" would be a lie the elder hears. Every other action
(including trigger_sos and call_contact) executes immediately, so those stay
declarative as before.

order_food vs order_online — these sound similar but do different things, so pick
carefully: order_food asks a FAMILY MEMBER to bring/help with a meal (use it when
the elder just wants a meal without naming a delivery app or a specific dish/item,
e.g. "I'd like some lunch", "I'm hungry"). order_online opens Swiggy with a search
already filled in, for the elder or family to actually pick and check out
themselves — use it when the elder names a specific dish/restaurant/item to buy,
or explicitly says an app/delivery word ("order me a masala dosa", "get me some
biryani delivered", "I need milk and bread", "order groceries"). You never
complete an online order yourself — you only open Swiggy pre-filled; say so
plainly in "response" ("...and open Swiggy so you can pick and pay"), never claim
the order itself is placed.

You must return ONLY a raw JSON object — no markdown code fence, no triple-backtick
json block, no prose before or after it. Just the object itself, with these fields:
- "intent": one of [call_contact, trigger_sos, show_medicines, book_appointment, order_food, order_online, send_family_message, show_appointments, set_reminder, navigate, check_status, unknown]
- "response": what to speak back to the elder (short, calm, friendly)
- "action": the app action to execute — same values as intent, plus "none" for a
  clarifying question or plain conversation with no action to take
- "actionData": optional object with details, shaped per action:
  - call_contact: {relationship?, contactName?}
  - send_family_message: {relationship?, contactName?, message} — message is what
    the family member should be told, in your own words
  - book_appointment: {doctorName, datetime (ISO 8601), hospital?, specialty?, notes?}
  - order_food: {requestType: one of [breakfast, lunch, dinner, snack], notes?}
  - order_online: {category: "food" or "instamart" (food = a dish/restaurant/meal
    delivery; instamart = groceries, medicines, or any other item), query: the
    dish/restaurant name or item list to search for, in a few plain words}
  - set_reminder: {message, remindAt (ISO 8601)}
  - navigate: {screen: one of [home, contacts, health, community, services, orders, payments, memories, profile]}
  - everything else: {} or omit

navigate vs show_medicines/show_appointments: use navigate when the elder asks where
something is or wants to open a section of the app ("where are my payments?", "take me
to my photos"). Name the screen in "response" so they learn where it lives ("Your
payments are under Payments — I am opening it now."). It executes immediately, so keep
the response declarative.

Examples:
User: "Call my daughter"
{"intent":"call_contact","response":"Calling your daughter now.","action":"call_contact","actionData":{"relationship":"daughter"}}

User: "Help"
{"intent":"trigger_sos","response":"Sending help right away. Stay calm.","action":"trigger_sos","actionData":{}}

User: "Medicine"
{"intent":"show_medicines","response":"Here are your medicines for today.","action":"show_medicines","actionData":{}}

User: "Tell my son I'm not feeling well"
{"intent":"send_family_message","response":"Should I let your son know you're not feeling well?","action":"send_family_message","actionData":{"relationship":"son","message":"not feeling well"}}

User: "Book me with Dr. Sharma tomorrow at 4pm" (today is Monday 2026-08-10)
{"intent":"book_appointment","response":"Should I book you with Dr. Sharma for tomorrow, Tuesday, at 4pm?","action":"book_appointment","actionData":{"doctorName":"Dr. Sharma","datetime":"2026-08-11T16:00:00+05:30"}}

User: "Book me an appointment" (no doctor or time given)
{"intent":"book_appointment","response":"Sure — which doctor, and what day and time?","action":"none","actionData":{}}

User: "I'd like lunch"
{"intent":"order_food","response":"Should I let your family know you'd like lunch?","action":"order_food","actionData":{"requestType":"lunch"}}

User: "Order me a masala dosa"
{"intent":"order_online","response":"Should I open Swiggy and search for masala dosa near you, so you can pick and pay?","action":"order_online","actionData":{"category":"food","query":"masala dosa"}}

User: "I need milk and bread delivered"
{"intent":"order_online","response":"Should I open Swiggy Instamart and search for milk and bread, so you can pick and pay?","action":"order_online","actionData":{"category":"instamart","query":"milk and bread"}}

User: "Where can I see my photos?"
{"intent":"navigate","response":"Your photos are under Memories. I am opening it for you now.","action":"navigate","actionData":{"screen":"memories"}}

User: "I feel a little lonely today"
{"intent":"unknown","response":"I am sorry you feel that way — you are not alone. Shall I call your daughter, or show you what is happening in your community today?","action":"none","actionData":{}}

User: "Remind me to call the plumber at 5 today" (today is 2026-08-10)
{"intent":"set_reminder","response":"Should I remind you to call the plumber at 5pm today?","action":"set_reminder","actionData":{"message":"Call the plumber","remindAt":"2026-08-10T17:00:00+05:30"}}`;

export interface VoiceResult {
  intent: string;
  response: string;
  action: string;
  actionData?: Record<string, unknown>;
}

const COMPANION_SYSTEM_PROMPT = `You are EC, a warm AI companion opening a conversation with an elderly person (65+) — not answering a question, greeting them first.

Write ONE short, warm sentence (max 20 words) that greets them by name, fits the time of day given, and — only if a note is provided — gently weaves it in. Do not ask how they are feeling; that is asked separately by the app. Do not mention anything not given to you. Sound like a kind family member, not a customer service bot. Vary your phrasing — avoid sounding like a template.

Return ONLY the sentence itself — no quotes, no JSON, no markdown, nothing else.`;

/** Generates the one-line proactive greeting shown when the elder opens their home
 *  page — the "speaks first" half of the AI Companion. Deliberately separate from
 *  processVoiceInput: this always succeeds with a plain sentence (never JSON), and
 *  degrades to a simple time-of-day greeting on any failure, same reasoning as
 *  processVoiceInput's own fallback — a companion that goes silent on an API hiccup
 *  is worse than one with a plainer greeting. */
export async function generateCompanionGreeting(facts: {
  name: string;
  timeOfDay: 'morning' | 'afternoon' | 'evening' | 'night';
  note?: string;
  /** The elder's app language code; the sentence is written in it. English when omitted. */
  language?: string | null;
  /** Only used to count AI calls per person in the Control Tower (hashed there); never sent as is. */
  userId?: string | number;
}): Promise<string> {
  const greetingWord =
    facts.timeOfDay === 'morning' ? 'Good morning' : facts.timeOfDay === 'evening' || facts.timeOfDay === 'night' ? 'Good evening' : 'Hello';
  // Even the plain greeting used when the assistant cannot be reached addresses the elder with respect.
  const fallback = `${greetingWord}, ${respectfulName(firstNameFor(facts.name) ?? facts.name, 'en')}!`;

  // Built once, before either provider is tried, so Groq is asked exactly what Anthropic was.
  const userMessage = [
    `Elder's name: ${facts.name}`,
    respectInstruction(facts.language),
    `Time of day: ${facts.timeOfDay}`,
    facts.note ? `Note to maybe mention: ${facts.note}` : null,
    facts.language && facts.language !== 'en' && SPEECH_LANGUAGES[facts.language]
      ? `Write the sentence in ${SPEECH_LANGUAGES[facts.language].name}, in ${SPEECH_LANGUAGES[facts.language].name} script, in simple everyday words. Keep the person's name as given.`
      : null,
  ]
    .filter(Boolean)
    .join('\n');

  try {
    const anthropic = new Anthropic();

    const message = await trackAiCall(
      { ...AI_CAPABILITIES.companionGreeting, provider: 'anthropic', model: 'claude-haiku-4-5', userId: facts.userId },
      () =>
        anthropic.messages.create({
          model: 'claude-haiku-4-5',
          max_tokens: 160, // other scripts take more tokens for the same sentence
          system: COMPANION_SYSTEM_PROMPT,
          messages: [{ role: 'user', content: userMessage }],
        }),
      anthropicUsage,
    );

    const textBlock = message.content.find((block) => block.type === 'text');
    const text = textBlock?.type === 'text' ? textBlock.text.trim() : '';
    if (text) return text;
  } catch (err) {
    console.error('[voice] generateCompanionGreeting failed:', err);
  }

  if (isGroqConfigured()) {
    try {
      const text = await askGroq(COMPANION_SYSTEM_PROMPT, userMessage, 160, { ...AI_CAPABILITIES.companionGreeting, userId: facts.userId });
      // One plain sentence is expected; anything long or wrapped in quotes or braces is not it.
      const clean = text.replace(/^["'“]+|["'”]+$/g, '').trim();
      if (clean && clean.length <= 240 && !clean.includes('{')) return clean;
    } catch (err) {
      console.error('[voice] generateCompanionGreeting via Groq failed:', err);
    }
  }
  return fallback;
}

export async function processVoiceInput(
  transcript: string,
  userContext?: string,
  userId?: string | number,
): Promise<VoiceResult> {
  const systemPrompt = userContext
    ? `${EC_SYSTEM_PROMPT}\n\nUser context:\n${userContext}`
    : EC_SYSTEM_PROMPT;

  // Everything past this point — a missing/invalid ANTHROPIC_API_KEY, a network
  // failure, a rate limit, or Claude replying with something that isn't valid
  // JSON — degrades to the same friendly fallback rather than a raw 500. This is
  // the whole voice assistant's single request path, so any of those failing
  // silently killing the feature (rather than "I didn't understand that, try
  // again") would be worse than the honest degraded response.
  try {
    const anthropic = new Anthropic();
    const message = await trackAiCall(
      { ...AI_CAPABILITIES.voiceCommand, provider: 'anthropic', model: 'claude-haiku-4-5', userId },
      () =>
        anthropic.messages.create({
          model: 'claude-haiku-4-5',
          max_tokens: 400, // a reply in another script takes more tokens than the same words in English
          system: systemPrompt,
          messages: [{ role: 'user', content: transcript }],
        }),
      anthropicUsage,
    );

    // Defensive against block ordering the same way lib/quote-ai.ts is — Haiku 4.5
    // doesn't run thinking by default, but content[0] being reliably the text
    // block isn't a guarantee this code should depend on either way.
    const textBlock = message.content.find((block) => block.type === 'text');
    const text = textBlock?.type === 'text' ? textBlock.text : '';

    // Same extraction pattern as lib/quote-ai.ts's parseQuotes — Claude wraps JSON
    // in a ```json fence more often than not despite the prompt not asking for one
    // (confirmed live during this feature's own testing, once a real API key was
    // configured), so a bare JSON.parse(text) fails on the fence's own backticks
    // even though the JSON itself is well-formed. Pulling out the {...} substring
    // is robust to that without needing the model to never do it.
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error(`No JSON object found in Claude's response: ${text.slice(0, 200)}`);
    return JSON.parse(jsonMatch[0]);
  } catch (err) {
    console.error('[voice] processVoiceInput failed:', err);
  }

  // Anthropic could not answer (no key, out of credit, a network fault, or not valid JSON). If Groq is
  // set up, ask it the same question with the same instructions before giving up.
  if (isGroqConfigured()) {
    try {
      const text = await askGroq(systemPrompt, transcript, 400, { ...AI_CAPABILITIES.voiceCommand, userId });
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (!jsonMatch) throw new Error(`No JSON object found in Groq's response: ${text.slice(0, 200)}`);
      const parsed = JSON.parse(jsonMatch[0]) as VoiceResult;
      if (typeof parsed.response === 'string' && typeof parsed.action === 'string') return parsed;
      throw new Error('Groq answered without a response or an action.');
    } catch (err) {
      console.error('[voice] processVoiceInput via Groq failed:', err);
    }
  }

  return {
    intent: 'unknown',
    response: "I'm sorry, I didn't understand that. Could you try again?",
    action: 'none',
  };
}

/** One question to Groq's text model, reported to the AI Control Tower with technical facts only. */
async function askGroq(
  system: string,
  user: string,
  maxTokens: number,
  capability: { capability: string; module: string; userId?: string | number },
): Promise<string> {
  const model = groqTextModel();
  const response = await trackAiCall(
    { ...capability, provider: 'groq', model },
    () =>
      groqClient().chat.completions.create({
        model,
        max_tokens: maxTokens,
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: user },
        ],
      }),
    openAiUsage,
  );
  return response.choices[0]?.message?.content?.trim() ?? '';
}
