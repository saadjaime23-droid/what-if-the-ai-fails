import { GoogleGenAI } from '@google/genai';

const PATIENCE = 12_000; // For each silence. A model that thinks for long needs more.
const ai = new GoogleGenAI({ httpOptions: { retryOptions: { attempts: 2 } } }); // Too many requests: by itself it does not try again.

/** show(text) gets the words. signal is the one of the request: request.signal, or an AbortController that you abort when the page closes. */
export async function answer(contents, show, signal, model = 'gemini-3.8-flash') {
  const silence = new AbortController();
  let alarm = setTimeout(() => silence.abort(), PATIENCE), why = null, text = ''; // It never answers.
  try {
    const stream = await ai.models.generateContentStream({ model, contents, config: { abortSignal: AbortSignal.any([signal, silence.signal].filter(Boolean)) } }); // The person leaves.
    for await (const piece of stream) {
      clearTimeout(alarm);
      alarm = setTimeout(() => silence.abort(), PATIENCE); // It stops in the middle.
      if (piece.text) { show(piece.text); text += piece.text; }
      why = piece.candidates?.[0]?.finishReason ?? why;
    }
  } finally { clearTimeout(alarm); }
  if (why !== 'STOP' || !text.trim()) throw new Error(`The answer is not whole: ${why}`); // It ends too soon. It runs out of room. It says no, or nothing.
}
