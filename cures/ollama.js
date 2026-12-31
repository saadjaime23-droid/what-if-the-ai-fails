import { Ollama } from 'ollama';

const PATIENCE = 60_000; // The first word of a local model waits until the model is in memory.

/** show(text) gets the words. signal is the one of the request: request.signal, or an AbortController that you abort when the page closes. */
export async function answer(messages, show, signal, model = 'llama3.2') {
  const silence = new AbortController(), either = AbortSignal.any([signal, silence.signal].filter(Boolean)); // The person leaves.
  const ai = new Ollama({ host: process.env.OLLAMA_HOST, fetch: (url, options) => fetch(url, { ...options, signal: either }) });
  let alarm = setTimeout(() => silence.abort(), PATIENCE), why = null, text = ''; // It never answers.
  try {
    for await (const piece of await ai.chat({ model, messages, stream: true })) {
      clearTimeout(alarm);
      alarm = setTimeout(() => silence.abort(), PATIENCE); // It stops in the middle.
      if (piece.message.content) show(piece.message.content);
      text += piece.message.content;
      why = piece.done_reason ?? why;
    }
  } finally { clearTimeout(alarm); }
  if (why !== 'stop' || !text.trim()) throw new Error(`The answer is not whole: ${why}`); // It runs out of room. It says nothing.
}
