// The same question with each library, as its first example does it: no options, no care. `node apps.mjs openai` or, as a server, `PORT=3000 node apps.mjs openai`.
import http from 'node:http';

const ask = 'Tell me a story', messages = [{ role: 'user', content: ask }];
export const APPS = {
  async openai(show) { const { default: OpenAI } = await import('openai'); for await (const piece of await new OpenAI().chat.completions.create({ model: 'gpt-6.1-terra', stream: true, messages })) show(piece.choices[0]?.delta?.content); },
  async 'openai-responses'(show) { const { default: OpenAI } = await import('openai'); for await (const event of await new OpenAI().responses.create({ model: 'gpt-6.1-terra', stream: true, input: ask })) if (event.type === 'response.output_text.delta') show(event.delta); },
  async anthropic(show) { const { default: Anthropic } = await import('@anthropic-ai/sdk'); for await (const event of await new Anthropic().messages.create({ model: 'claude-haiku-5-5', max_tokens: 1000, stream: true, messages })) if (event.type === 'content_block_delta') show(event.delta.text); },
  async vercel(show) { const { streamText } = await import('ai'), { openai } = await import('@ai-sdk/openai'); for await (const text of streamText({ model: openai('gpt-6.1-terra'), messages }).textStream) show(text); },
  async langchain(show) { const { ChatOpenAI } = await import('@langchain/openai'); for await (const piece of await new ChatOpenAI({ model: 'gpt-6.1-terra' }).stream(ask)) show(piece.content); },
  async google(show) { const { GoogleGenAI } = await import('@google/genai'); for await (const piece of await new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY }).models.generateContentStream({ model: 'gemini-3.8-flash', contents: ask })) show(piece.text); },
  async ollama(show) { const { Ollama } = await import('ollama'); for await (const piece of await new Ollama({ host: process.env.OLLAMA_HOST }).chat({ model: 'llama3.2', stream: true, messages })) show(piece.message?.content); },
};
const app = APPS[process.argv[2]];
if (process.env.PORT) http.createServer(async (request, response) => { try { await app((text) => response.write(text || '')); response.end(); } catch { response.statusCode = 500; response.end('Something went wrong'); } }).listen(Number(process.env.PORT), '127.0.0.1');
else if (app) await app((text) => process.stdout.write(text ?? ''));
