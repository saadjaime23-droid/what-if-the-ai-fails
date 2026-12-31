import OpenAI from 'openai';

const PATIENCE = 12_000; // For each silence. A model that thinks for long needs more.
const ai = new OpenAI({ timeout: PATIENCE, maxRetries: 1 }); // It is down. It never answers.

/** show(text) gets the words. signal is the one of the request: request.signal, or an AbortController that you abort when the page closes. */
export async function answer(messages, show, signal, model = 'gpt-6.1-terra') {
  const silence = new AbortController();
  let alarm = setTimeout(() => silence.abort(), 3 * PATIENCE), why = null, text = '';
  try {
    const stream = await ai.chat.completions.create({ model, messages, stream: true }, { signal: AbortSignal.any([signal, silence.signal].filter(Boolean)) }); // The person leaves.
    for await (const piece of stream) {
      clearTimeout(alarm);
      alarm = setTimeout(() => silence.abort(), PATIENCE); // It stops in the middle. The timeout of the library ends with the first byte.
      const words = piece.choices[0]?.delta?.content ?? '';
      why = piece.choices[0]?.finish_reason ?? why;
      if (words) show(words);
      text += words;
    }
  } finally { clearTimeout(alarm); }
  if (why !== 'stop' || !text.trim()) throw new Error(`The answer is not whole: ${why}`); // It ends too soon. It runs out of room. It says no, or nothing.
}
