import OpenAI from 'openai';

const PATIENCE = 12_000; // For each silence. A model that thinks for long needs more.
const ai = new OpenAI({ timeout: PATIENCE, maxRetries: 1 }); // It is down. It never answers.

/** show(text) gets the words. signal is the one of the request: request.signal, or an AbortController that you abort when the page closes. */
export async function answer(input, show, signal, model = 'gpt-6.1-terra') {
  const silence = new AbortController();
  let alarm = setTimeout(() => silence.abort(), 3 * PATIENCE), whole = false, text = '';
  try {
    const stream = await ai.responses.create({ model, input, stream: true }, { signal: AbortSignal.any([signal, silence.signal].filter(Boolean)) }); // The person leaves.
    for await (const event of stream) {
      clearTimeout(alarm);
      alarm = setTimeout(() => silence.abort(), PATIENCE); // It stops in the middle. The timeout of the library ends with the first byte.
      if (event.type === 'response.output_text.delta') { show(event.delta); text += event.delta; }
      whole = event.type === 'response.completed'; // The last event. The others are response.incomplete and response.failed.
    }
  } finally { clearTimeout(alarm); }
  if (!whole || !text.trim()) throw new Error('The answer is not whole.'); // It ends too soon. It runs out of room. It says no, or nothing.
}
