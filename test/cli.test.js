import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { test } from 'node:test';

const run = (...words) => new Promise((done) => { const child = spawn(process.execPath, ['bin/what-if-the-ai-fails.js', ...words], { env: { ...process.env, PORT: '41420', NO_COLOR: '1' } }); let out = '', err = ''; child.stdout.on('data', (piece) => { out += piece; }); child.stderr.on('data', (piece) => { err += piece; }); child.on('close', (code) => done({ code, out, err })); });

test('help, version and mistakes', async () => {
  assert.match((await run('--help')).out, /--start "npm run dev"/); assert.match((await run('--version')).out, /^\d+\.\d+\.\d+/); assert.equal((await run()).code, 2);
  assert.match((await run('http://localhost:1', '--only', 'rain')).err, /There is no day called "rain"/); assert.match((await run('http://localhost:1', '--wat')).err, /I do not know --wat/);
  assert.match((await run('--start', 'npm start', '--', 'node', 'x')).err, /only one of the two/); assert.match((await run('http://localhost:1', '--only', '')).err, /at least one day/); assert.match((await run('http://localhost:1', '--port', '1.5')).err, /whole number/);
});
test('an app that is not there', async () => { const { code, err } = await run('http://127.0.0.1:9/chat', '--port', '0'); assert.equal(code, 2); assert.match(err, /Nobody answers at 127\.0\.0\.1:9/); assert.match(err, /OPENAI_BASE_URL=http:\/\/127\.0\.0\.1:\d+\/v1/); });
test('the report of an app', { timeout: 60000 }, async () => {
  const { code, out } = await run('http://127.0.0.1:41420/', '--body', '{"message":"hi"}', '--start', 'node fixtures/careless.js', '--port', '0', '--patience', '1.5', '--only', 'cut,silent,key,overloaded');
  assert.equal(code, 1); assert.match(out, /2 of 4 bad days fall on the person who asks/); assert.match(out, /The person saw the end of your API key/); assert.match(out, /Look at how the answer ends/); assert.doesNotMatch(out, /undefined|NaN|\[object/);
});
test('as JSON', { timeout: 60000 }, async () => {
  const { code, out } = await run('--json', '--only', 'overloaded', '--patience', '10', '--', 'node', 'fixtures/script.js'), found = JSON.parse(out);
  assert.equal(code, 0); assert.equal(found.verdict, 'holds'); assert.equal(found.days[0].says, 'It ended with an error.');
});
test('an app that always says it, and shows its key', { timeout: 60000 }, async () => {
  const { code, out } = await run('http://127.0.0.1:41420/', '--body', '{"message":"hi"}', '--start', 'node fixtures/careless.js', '--patience', '1.5', '--only', 'key'); assert.equal(code, 1); assert.match(out, /also sees your key/); assert.doesNotMatch(out, /It holds/);
});
