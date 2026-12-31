import { ChatOpenAI } from '@langchain/openai';

const PATIENCE = 12_000; // For each silence. A model that thinks for long needs more.
const ai = new ChatOpenAI({ model: 'gpt-6.1-terra', timeout: PATIENCE, maxRetries: 1 }); // It never answers. It is down: without maxRetries it asks 7 times.

/** show(text) gets the words. signal is the one of the request: request.signal, or an AbortController that you abort when the page closes. */
export async function answer(messages, show, signal, model = ai) {
  const silence = new AbortController();
  let alarm = setTimeout(() => silence.abort(), 3 * PATIENCE), why = null, text = '';
  try {
    const stream = await model.stream(messages, { signal: AbortSignal.any([signal, silence.signal].filter(Boolean)) }); // The person leaves.
    for await (const piece of stream) {
      clearTimeout(alarm);
      alarm = setTimeout(() => silence.abort(), PATIENCE); // It stops in the middle.
      if (piece.text) show(piece.text);
      text += piece.text;
      why = piece.response_metadata?.finish_reason ?? why;
    }
  } finally { clearTimeout(alarm); }
  if (why !== 'stop' || !text.trim()) throw new Error(`The answer is not whole: ${why}`); // It ends too soon. It runs out of room. It says no, or nothing.
}
