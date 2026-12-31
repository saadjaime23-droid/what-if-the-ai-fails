import { openai } from '@ai-sdk/openai';
import { streamText } from 'ai';

const PATIENCE = 12_000; // For each silence. A model that thinks for long needs more.

/** show(text) gets the words. signal is the one of the request: request.signal, or an AbortController that you abort when the page closes. */
export async function answer(messages, show, signal, model = openai('gpt-6.1-terra')) {
  const silence = new AbortController();
  let alarm = setTimeout(() => silence.abort(), PATIENCE), why = null, text = ''; // It never answers. (timeout.firstChunkMs begins to count when the AI has already answered.)
  const { stream } = streamText({
    model, messages,
    maxRetries: 1, // It is down.
    abortSignal: AbortSignal.any([signal, silence.signal].filter(Boolean)), // The person leaves.
    onError: () => {}, // By itself it writes the error in the console.
  });
  try {
    for await (const part of stream) { // Not textStream: that one leaves the errors out.
      clearTimeout(alarm);
      alarm = setTimeout(() => silence.abort(), PATIENCE); // It stops in the middle.
      if (part.type === 'error') throw part.error;
      if (part.type === 'abort') throw new Error('It took too long, or the person left.');
      if (part.type === 'text-delta') { show(part.text); text += part.text; }
      if (part.type === 'finish') why = part.finishReason;
    }
  } finally { clearTimeout(alarm); }
  if (why !== 'stop' || !text.trim()) throw new Error(`The answer is not whole: ${why}`); // It ends too soon. It runs out of room. It says no, or nothing.
}
