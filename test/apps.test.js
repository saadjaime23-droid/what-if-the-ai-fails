import assert from 'node:assert/strict';
import { test } from 'node:test';
import { investigate } from '../src/index.js';

const at = (name, port) => ({ request: { url: `http://127.0.0.1:${port}/`, method: 'POST', body: '{"message":"hi"}' }, startWith: `node fixtures/${name}.js`, port: 0, patience: 1500, env: { ...process.env, PORT: String(port) } });
const verdicts = ({ days }) => Object.fromEntries(days.map((day) => [day.day, day.verdict]));

test('a chat as it is usually written', { timeout: 60000 }, async () => {
  const found = await investigate(at('careless', 41411)); assert.equal(found.verdict, 'fails'); assert.equal(found.good.calls, 1); assert.equal(found.sees, true);
  assert.deepEqual(verdicts(found), { busy: 'says', overloaded: 'says', money: 'says', key: 'says', page: 'says', gone: 'says', silent: 'waits', stalls: 'waits', cut: 'half', snaps: 'says', inside: 'half', limit: 'half', refuses: 'blank', empty: 'blank', long: 'says', leaves: 'keeps' });
  assert.equal(found.days.find(({ day }) => day === 'key').leak, 'key'); assert.equal(found.after.well, true);
});
test('the same chat, with care', { timeout: 60000 }, async () => {
  const found = await investigate(at('careful', 41412)), seen = verdicts(found); assert.equal(found.verdict, 'holds', JSON.stringify(seen));
  assert.equal(seen.busy, 'recovers'); assert.equal(seen.leaves, 'stops'); assert.equal(seen.silent, 'says');
});
test('an app that goes down is started again for the next day', { timeout: 60000 }, async () => {
  const found = await investigate({ ...at('fragile', 41413), only: ['overloaded', 'gone', 'empty'] }), seen = verdicts(found);
  assert.equal(found.days.length, 3); assert.ok(['dies', 'breaks'].includes(seen.gone), seen.gone); assert.equal(found.door, 'Anthropic');
});
test('an app that goes down in the middle of its answer, and that asks the AI twice', { timeout: 60000 }, async () => {
  const found = await investigate({ ...at('crashing', 41414), only: ['inside', 'limit', 'leaves'] }), seen = verdicts(found);
  assert.deepEqual(seen, { inside: 'dies', limit: 'half', leaves: 'stops' });
});
test('a program', { timeout: 60000 }, async () => {
  const found = await investigate({ command: 'node fixtures/script.js', patience: 1500, only: ['overloaded', 'cut', 'limit', 'silent', 'leaves'] });
  assert.deepEqual(verdicts(found), { overloaded: 'says', silent: 'waits', cut: 'says', limit: 'half' });
});
test('an app that never asks the AI', { timeout: 60000 }, async () => { assert.equal((await investigate({ command: 'node -e 1', patience: 5000 })).verdict, 'elsewhere'); });
