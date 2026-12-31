// What each library does by itself on each bad day, and what it does with the cure.
//   node run.mjs                 all of them, except the long waits
//   node run.mjs --long          also how long they wait for an AI that does not answer (up to 40 minutes)
//   node run.mjs --only openai-js,google-py   --check (compare with results.json and do not write)
import fs from 'node:fs';
import { DAYS } from '../src/days.js';
import { investigate, open, judge } from '../src/index.js';
import { execute, surroundings } from '../src/run.js';

const here = new URL('.', import.meta.url), words = process.argv.slice(2), long = words.includes('--long'), check = words.includes('--check'), only = words.includes('--only') ? words[words.indexOf('--only') + 1].split(',') : null;
const python = process.env.PYTHON ?? 'python3', file = new URL('results.json', here), old = JSON.parse(fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '{}');
const JS = { openai: 'openai', 'openai-responses': 'openai', anthropic: '@anthropic-ai/sdk', vercel: 'ai', langchain: '@langchain/openai', google: '@google/genai', ollama: 'ollama' };
const PY = { openai: 'openai', 'openai-responses': 'openai', anthropic: 'anthropic', langchain: 'langchain-openai', google: 'google-genai', ollama: 'ollama', litellm: 'litellm' };
const list = [...Object.entries(JS).map(([name, library]) => ({ key: `${name}-js`, name, library, js: true })), ...Object.entries(PY).map(([name, library]) => ({ key: `${name}-py`, name, library }))].filter(({ key }) => !only || only.includes(key));
const quick = DAYS.filter(({ key, page }) => !page && !['silent', 'stalls'].includes(key)).map(({ key }) => key);
const round = (ms) => (ms < 10000 ? Math.round(ms / 100) / 10 : Math.round(ms / 1000));

async function days(command, keys, patience) {
  const ai = await open(), env = surroundings(ai.url), cwd = here, out = {};
  try {
    ai.today('fine'); const good = await execute(command, { env, cwd, patience: 120000 });
    if (good.code !== 0 || !ai.calls.length) throw new Error(`${command} fails on a good day:\n${good.all.slice(-1500)}`);
    const start = good.ms, family = ai.calls[0].door.family;
    for (const key of keys) {
      if (DAYS.find((day) => day.key === key).not?.includes(family)) continue;
      ai.today(key); const seen = await execute(command, { env, cwd, patience }), told = judge({ day: key, good, seen, calls: ai.calls, command: true });
      out[key] = { does: told.verdict, calls: told.calls, seconds: round(['silent', 'stalls'].includes(key) ? seen.ms : Math.max(0, seen.ms - start)) };
    }
  } finally { await ai.close(); }
  return out;
}
/** When the person leaves: the same app, as a server. */
async function leaving({ name, js }, port) {
  const id = name.replace('-', '_'), found = await investigate({ request: { url: `http://127.0.0.1:${port}/`, method: 'POST', body: '{}' }, port: 0, patience: 20000, only: ['leaves'], cwd: here, startWith: js ? `node apps.mjs ${name}` : `${python} -m uvicorn apps:server --port ${port} --log-level error`, env: { ...process.env, ...(js ? { PORT: String(port) } : { APP: id }) } });
  return { does: found.days[0]?.verdict ?? found.verdict, calls: 1 };
}
const version = async ({ library, js }) => (js ? JSON.parse(fs.readFileSync(new URL(`node_modules/${library}/package.json`, here), 'utf8')).version : (await execute(`${python} -c "import importlib.metadata as m; print(m.version('${library}'))"`, { env: process.env, patience: 30000 })).text.trim());

const results = { ...old }; let port = Number(process.env.FIRST_PORT ?? 42100), wrong = 0;
await Promise.all(list.map(async (each, turn) => {
  const { key, name, js } = each, id = name.replace('-', '_'), command = js ? `node apps.mjs ${name}` : `${python} apps.py ${id}`, before = old[key] ?? { days: {} }, mine = port++;
  await new Promise((done) => setTimeout(done, turn * 400));
  const alone = await days(command, quick, 180000); alone.leaves = await leaving(each, mine);
  if (long) Object.assign(alone, await days(command, ['silent'], 2700000), await days(command, ['stalls'], 2700000));
  const cured = fs.existsSync(new URL(`../cures/${name}.${js ? 'js' : 'py'}`, here)) ? await days(js ? `node cures.mjs ${name}` : `${python} cures.py ${name}`, [...quick, 'silent', 'stalls'], 60000) : null;
  results[key] = { version: await version(each), days: { ...before.days, ...alone }, ...(cured && { cured: Object.fromEntries(Object.entries(cured).map(([day, { does }]) => [day, does])) }) };
  for (const [day, { does }] of Object.entries(alone)) if (before.days[day] && before.days[day].does !== does) { wrong++; console.log(`::warning::${key} ${results[key].version}: on the day "${day}" it was "${before.days[day].does}" (${before.version}) and now it is "${does}"`); }
  for (const [day, { does }] of Object.entries(cured ?? {})) if (!['recovers', 'says'].includes(does)) { wrong++; console.log(`::error::The cure of ${key} (${results[key].version}) does not hold on the day "${day}": ${does}`); process.exitCode = 1; }
  console.log(key.padEnd(20), results[key].version.padEnd(10), Object.entries(alone).map(([day, { does, calls, seconds }]) => `${day}:${does}${calls > 1 ? `×${calls}` : ''}${seconds > 3 ? ` ${seconds}s` : ''}`).join(' '), '| cured:', cured ? [...new Set(Object.values(cured).map(({ does }) => does))].join('+') : '-');
}));
if (!check) fs.writeFileSync(file, `${JSON.stringify(Object.fromEntries(Object.keys(results).sort().map((key) => [key, results[key]])), null, 1)}\n`);
console.log(wrong ? `\n${wrong} things changed.` : '\nEverything as it was written.');
