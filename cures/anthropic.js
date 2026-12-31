import Anthropic from '@anthropic-ai/sdk';

const PATIENCE = 12_000; // For each silence. A model that thinks for long needs more.
const ai = new Anthropic({ timeout: PATIENCE, maxRetries: 1 }); // It is down. It never answers.

/** show(text) gets the words. signal is the one of the request: request.signal, or an AbortController that you abort when the page closes. */
export async function answer(messages, show, signal, model = 'claude-haiku-5-5') {
  const silence = new AbortController();
  let alarm = setTimeout(() => silence.abort(), 3 * PATIENCE), why = null, text = '';
  try {
    const stream = await ai.messages.create({ model, messages, max_tokens: 4096, stream: true }, { signal: AbortSignal.any([signal, silence.signal].filter(Boolean)) }); // The person leaves.
    for await (const event of stream) {
      clearTimeout(alarm);
      alarm = setTimeout(() => silence.abort(), PATIENCE); // It stops in the middle. The timeout of the library ends with the first byte.
      if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') { show(event.delta.text); text += event.delta.text; }
      if (event.type === 'message_delta') why = event.delta.stop_reason;
    }
  } finally { clearTimeout(alarm); }
  if (why !== 'end_turn' || !text.trim()) throw new Error(`The answer is not whole: ${why}`); // It ends too soon. It runs out of room. It says no, or nothing.
}
