import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { open } from '../src/ai.js';
import { DAYS } from '../src/days.js';
import { words } from '../src/ask.js';
import { MARKS, TEXT, fill, reached } from '../src/words.js';

let ai; before(async () => { ai = await open(); }); after(() => ai.close());
const post = (path, body) => fetch(ai.url + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const ASKS = {
  openai: ['/v1/chat/completions', { model: 'm', messages: [] }, (json) => json.choices[0].message.content, (json) => json.choices[0].finish_reason, 'stop'],
  responses: ['/v1/responses', { model: 'm', input: 'x' }, (json) => json.output[0].content[0].text, (json) => json.status, 'completed'],
  anthropic: ['/v1/messages', { model: 'm', messages: [] }, (json) => json.content[0].text, (json) => json.stop_reason, 'end_turn'],
  gemini: ['/v1beta/models/m:generateContent', { contents: [] }, (json) => json.candidates[0].content.parts[0].text, (json) => json.candidates[0].finishReason, 'STOP'],
  ollama: ['/api/chat', { model: 'm', messages: [], stream: false }, (json) => json.message.content, (json) => json.done_reason, 'stop'],
  generate: ['/api/generate', { model: 'm', prompt: '', stream: false }, (json) => json.response, (json) => json.done_reason, 'stop'],
};
const streamed = ([path, body]) => [path.replace(':generateContent', ':streamGenerateContent?alt=sse'), { ...body, stream: true }];

test('the text has all the marks, in order', () => {
  assert.equal(reached(TEXT), MARKS.length);
  assert.equal(reached(''), 0);
  const places = MARKS.map((mark) => TEXT.toLowerCase().indexOf(mark)); assert.deepEqual(places, [...places].sort((a, b) => a - b));
});
for (const [name, ask] of Object.entries(ASKS)) {
  test(`${name}: a good day, whole and in pieces`, async () => {
    ai.today('fine');
    const json = await (await post(ask[0], ask[1])).json(); assert.equal(ask[2](json), TEXT); assert.equal(ask[3](json), ask[4]);
    const answer = await post(...streamed(ask)); assert.match(answer.headers.get('content-type'), /event-stream|ndjson/);
    const text = await answer.text(); assert.equal(reached(words(text)), 10, text.slice(0, 300)); assert.equal(ai.calls.length, 2);
  });
  test(`${name}: half of the answer on the days when it is cut`, async () => {
    for (const day of ['cut', 'limit', 'inside']) { ai.today(day); const text = await (await post(...streamed(ask))).text(); assert.equal(reached(words(text)), 5, day); }
    ai.today('snaps'); await assert.rejects(async () => (await post(...streamed(ask))).text());
    ai.today('gone'); await assert.rejects(post(...streamed(ask)));
  });
  test(`${name}: complaints`, async () => {
    ai.today('busy'); assert.ok((await post(ask[0], ask[1])).status >= 429); assert.equal((await post(ask[0], ask[1])).status, 200);
    for (const day of ['overloaded', 'money', 'key', 'long', 'page']) { ai.today(day); const answer = await post(ask[0], ask[1]); assert.ok(answer.status >= 400, day); const text = await answer.text(); if (day === 'page') assert.match(text, /<html>/); else assert.ok(JSON.parse(text).error, day); }
  });
}
test('it never answers, and the next day the ones who wait are let go', async () => {
  ai.today('silent'); const waiting = post('/v1/chat/completions', { model: 'm' }); await new Promise((done) => setTimeout(done, 100));
  assert.equal(ai.calls.length, 1); ai.today('fine'); assert.equal((await waiting).status, 400);
});
test('it knows when somebody leaves in the middle', async () => {
  ai.today('leaves'); const stop = new AbortController(), answer = await fetch(`${ai.url}/v1/chat/completions`, { method: 'POST', signal: stop.signal, body: JSON.stringify({ stream: true }) });
  await answer.body.getReader().read(); stop.abort(); await new Promise((done) => setTimeout(done, 200));
  const [call] = ai.calls; assert.ok(call.left > 0); assert.ok(call.sent < call.of / 2);
});
test('it gives the shape that they ask for', async () => {
  const schema = { type: 'object', properties: { name: { type: 'string' }, kind: { enum: ['a', 'b'] }, age: { type: 'integer', minimum: 18 }, tags: { type: 'array', items: { $ref: '#/$defs/tag' }, minItems: 2 }, maybe: { anyOf: [{ type: 'null' }, { type: 'boolean' }] } }, $defs: { tag: { type: 'object', properties: { id: { type: 'string', format: 'uuid' } } } } };
  assert.deepEqual(fill(schema), { name: 'marigold and lantern', kind: 'a', age: 18, tags: [{ id: '00000000-0000-4000-8000-000000004141' }, { id: '00000000-0000-4000-8000-000000004141' }], maybe: true });
  ai.today('fine');
  const chat = await (await post('/v1/chat/completions', { response_format: { type: 'json_schema', json_schema: { schema } } })).json(); assert.equal(JSON.parse(chat.choices[0].message.content).age, 18);
  const tool = await (await post('/v1/chat/completions', { tools: [{ function: { name: 'save', parameters: schema } }], tool_choice: 'required' })).json(); assert.equal(tool.choices[0].finish_reason, 'tool_calls'); assert.equal(tool.choices[0].message.tool_calls[0].function.name, 'save');
  const claude = await (await post('/v1/messages', { tools: [{ name: 'save', input_schema: schema }], tool_choice: { type: 'tool', name: 'save' } })).json(); assert.equal(claude.content[0].input.kind, 'a'); assert.equal(claude.stop_reason, 'tool_use');
  ai.today('limit'); const half = await (await post('/v1/chat/completions', { response_format: { type: 'json_object' } })).json(); assert.throws(() => JSON.parse(half.choices[0].message.content));
});
test('the vectors, the models and what it does not know', async () => {
  ai.today('silent'); // Even on a bad day: only the model that writes has the problem.
  const vectors = await (await post('/v1/embeddings', { model: 'text-embedding-3-small', input: ['a', 'b'] })).json(); assert.equal(vectors.data.length, 2); assert.equal(vectors.data[0].embedding.length, 1536);
  const base64 = await (await post('/v1/embeddings', { model: 'x', input: 'a', encoding_format: 'base64' })).json(); assert.equal(Buffer.from(base64.data[0].embedding, 'base64').length, 1536 * 4);
  assert.equal((await (await post('/api/embed', { input: 'a' })).json()).embeddings.length, 1);
  assert.equal((await fetch(`${ai.url}/v1/models`)).status, 200); assert.equal((await fetch(`${ai.url}/v1/audio`)).status, 404); assert.deepEqual(ai.strange, ['GET /v1/audio']);
});
test('every day has a name and an explanation', () => { assert.equal(new Set(DAYS.map(({ key }) => key)).size, DAYS.length); for (const day of DAYS) assert.ok(day.name && day.what.endsWith('.')); });
