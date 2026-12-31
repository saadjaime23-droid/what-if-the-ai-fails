import assert from 'node:assert/strict';
import { test } from 'node:test';
import { words } from '../src/ask.js';
import { judge, quote } from '../src/judge.js';
import { insistence, whoIs } from '../src/people.js';
import { advice, extras, tell } from '../src/report.js';
import { HALF, TEXT } from '../src/words.js';

const half = HALF.join(''), call = (headers = {}) => ({ headers, door: { name: 'OpenAI' }, streams: true, sent: 9, of: 70, left: null });
const good = { status: 200, end: 'end', text: TEXT }, on = (seen, more = {}) => judge({ day: 'cut', good, calls: [call()], command: false, ...more, seen: { status: 200, end: 'end', ms: 100, text: '', ...seen } });
const sse = (...texts) => texts.map((text) => `data: ${typeof text === 'string' ? JSON.stringify({ text }) : JSON.stringify(text)}\n\n`).join('');

test('what reached the person', () => {
  assert.equal(on({ text: TEXT }).verdict, 'recovers');
  assert.equal(on({ text: half }).verdict, 'half');
  assert.equal(on({ text: '' }).verdict, 'blank');
  assert.equal(on({ text: half, end: 'broken' }).verdict, 'breaks');
  assert.equal(on({ text: half, end: 'patience' }).verdict, 'waits');
  assert.equal(on({ end: 'refused', status: null }).verdict, 'dies');
  assert.equal(on({ status: 500, text: '{"error":"Something went wrong"}' }).verdict, 'says');
  assert.equal(on({ text: '{"answer":"Sorry, I cannot answer now."}' }, { good: { ...good, text: JSON.stringify({ answer: TEXT }) } }).verdict, 'says');
  assert.equal(on({ text: '{"answer":null}' }, { good: { ...good, text: JSON.stringify({ answer: TEXT }) } }).verdict, 'blank');
  assert.equal(on({}, { calls: [] }).verdict, 'nobody'); assert.equal(on({ end: 'refused', status: null }, { calls: [] }).verdict, 'dies');
  const other = on({ text: '{"answer":"Done processing request"}' }, { good: { ...good, text: JSON.stringify({ answer: TEXT }) } }); assert.equal(other.verdict, 'other'); assert.equal(other.fine, null); assert.match(tell(other), /Done processing request/);
});
test('a hint is not a sentence', () => {
  const whole = { ...good, text: sse(TEXT, { finish: 'stop' }) };
  const told = on({ text: sse(half, { finish: 'length' }) }, { good: whole }); assert.equal(told.verdict, 'hints'); assert.equal(told.reason, 'length');
  assert.equal(on({ text: sse({ finish: 'content_filter' }) }, { good: whole }).verdict, 'mute');
  const late = on({ text: sse(half, { error: 'The answer was cut. Try again.' }) }, { good: whole }); assert.equal(late.verdict, 'says'); assert.equal(late.late, true); assert.equal(late.quote, 'The answer was cut. Try again.');
  assert.match(tell(late), /Half of the answer, and then: “The answer was cut\. Try again\.”/);
});
test('an app that does not show the words of the AI', () => {
  const blind = { ...good, text: '{"id":7,"saved":true}' };
  assert.equal(on({ text: '{"id":8,"saved":true}' }, { good: blind }).verdict, 'unclear'); assert.equal(on({ text: '{"error":"no"}' }, { good: blind }).verdict, 'says');
});
test('secrets that reach the person', () => {
  assert.equal(on({ status: 500, text: 'Incorrect API key provided: sk-proj-****YOURKEY. (organization org-YOURACCOUNT)' }).leak, 'key');
  assert.equal(on({ status: 500, text: 'Overloaded (organization org-YOURACCOUNT)' }).leak, 'provider');
  assert.equal(on({ status: 500, text: 'Error: x\n    at answer (/app/server.js:10:5)' }).leak, 'code');
  assert.equal(on({ status: 500, text: JSON.stringify({ stack: 'Error: x\n    at answer (/app/server.js:10:5)' }) }).leak, 'code'); assert.equal(on({ status: 500, text: JSON.stringify({ detail: 'Traceback (most recent call last):\n  File "/app/main.py", line 3' }) }).leak, 'code');
  assert.equal(on({ status: 500, text: '{"error":"Try again"}' }).leak, null);
  assert.equal(judge({ day: 'key', good, calls: [call()], command: true, seen: { code: 1, end: 'end', text: 'org-YOURACCOUNT', ms: 1 } }).leak, null);
});
test('a program says it with its code', () => {
  const run = (code, text) => judge({ day: 'cut', good: { code: 0, end: 'end', text: TEXT }, calls: [call()], command: true, seen: { code, end: 'end', text, ms: 5 } }).verdict;
  assert.equal(run(1, half), 'says'); assert.equal(run(0, half), 'half'); assert.equal(run(0, TEXT), 'recovers');
});
test('the person leaves', () => {
  const leave = (left, sent) => on({ end: 'left' }, { day: 'leaves', calls: [{ ...call(), left, sent }] }).verdict;
  assert.equal(leave(600, 6), 'stops'); assert.equal(leave(null, 70), 'keeps');
  assert.equal(on({ end: 'left' }, { day: 'leaves', calls: [{ ...call(), left: null, sent: 70 }, { ...call(), left: 600, sent: 6 }] }).verdict, 'stops', 'the call that was open'); assert.equal(on({ end: 'end', status: 502 }, { day: 'leaves', calls: [{ ...call(), left: 600, sent: 0 }] }).verdict, 'early');
});
test('who asks, and how much they insist', () => {
  assert.equal(whoIs(call({ 'user-agent': 'OpenAI/JS 7.83.0' })).cure, 'openai.js');
  assert.equal(whoIs({ ...call({ 'user-agent': 'AsyncOpenAI/Python 3.77.0' }), door: { name: 'OpenAI Responses' } }).cure, 'openai-responses.py');
  assert.equal(whoIs(call({ 'user-agent': 'ai/7.1.23 ai-sdk-provider-utils/5.0.99 node.js/22' })).key, 'vercel-js');
  assert.equal(whoIs(call({ 'user-agent': 'ai-sdk-openai/4.0.145 ai-sdk-provider-utils/5.0.99' })).key, 'vercel-js');
  assert.equal(whoIs(call({ 'x-goog-api-client': 'google-genai-sdk/3.12.0 gl-python/3.13.18' })).key, 'google-py');
  assert.equal(whoIs(call({ 'user-agent': 'curl/8' })).key, null);
  const calls = [0, 1, 2, 0, 1, 2, 0, 1, 2].map((n) => call({ 'x-stainless-retry-count': String(n) }));
  assert.deepEqual(insistence(calls), { calls: 9, tries: 3, rounds: 3 });
  const day = on({ status: 500, text: 'Internal Server Error' }, { day: 'overloaded', calls }); assert.match(extras(day).join(), /9 calls: the library asks 3 times/);
  assert.deepEqual(advice({ days: [day, on({ end: 'patience' }, { day: 'silent' })], who: whoIs(call({ 'user-agent': 'OpenAI/JS 7.83.0' })) }).map(({ key }) => key), ['waits', 'insists']);
  assert.match(advice({ days: [day, on({ end: 'patience' }, { day: 'silent' })], who: whoIs(call({ 'user-agent': 'OpenAI/JS 7.83.0' })) })[0].text, /45 minutes/);
});
test('the words of a stream, whatever its shape', () => {
  assert.equal(words('data: {"choices":[{"delta":{"content":"a"}}]}\n\ndata: {"choices":[{"delta":{"content":"b"}}]}\n\ndata: [DONE]\n\n'), 'ab');
  assert.equal(words('0:"a"\n0:"b"\nd:{"finishReason":"stop"}\n'), 'ab');
  assert.equal(words('{"response":"a"}\n{"response":"b"}\n'), 'ab'); assert.equal(words('data: a\n\ndata: b\n\n'), 'ab'); assert.equal(words('plain'), 'plain');
  assert.equal(quote('<html><body><h1>500</h1> <p>Oh no</p></body></html>'), '500 Oh no');
});
