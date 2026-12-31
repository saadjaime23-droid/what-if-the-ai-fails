import { open } from './ai.js';
import { ask, words } from './ask.js';
import { DAYS } from './days.js';
import { judge } from './judge.js';
import { whoIs } from './people.js';
import { alive, execute, kill, ready, start, surroundings } from './run.js';
import { reached } from './words.js';

export { DAYS, judge, open, whoIs };
const rest = (ms) => new Promise((done) => setTimeout(done, ms));

/**
 * Breaks the AI in every way, one at a time, and looks at what your app does.
 * request: { url, method, headers, body }, or command: a program to run each time. startWith: how to start the app, if this has to do it.
 * Returns { good, days, after, who, … }. onDay(day, result) is called when one ends.
 */
export async function investigate({ request = null, command = null, startWith = null, port = startWith || command ? 0 : 4141, host, patience = 30000, only = null, cwd, env = process.env }, { onStep = () => {}, onDay = () => {} } = {}) {
  const ai = await open({ port, host }), around = surroundings(ai.url, env); let app = null, log = '';
  const wake = async () => {
    app = start(startWith, { env: around, cwd }); app.stdout.on('data', (piece) => { log = (log + piece).slice(-4000); }); app.stderr.on('data', (piece) => { log = (log + piece).slice(-4000); });
    if (!await ready(request.url, app, 90000)) throw Object.assign(new Error(`The app did not start: nobody listens at ${new URL(request.url).host}.`), { code: 'START', log });
    await rest(300);
  };
  const once = async (day, options = {}) => { ai.today(day); const seen = command ? await execute(command, { env: around, cwd, patience }) : await ask(request, { patience, ...options }); return { seen, calls: ai.calls, strange: [...ai.strange] }; };
  try {
    if (startWith) { onStep('start'); await wake(); }
    onStep('good');
    let good = await once('fine', { patience: Math.max(patience, 60000) });
    // The first request of a server in development can take long, or fail while it compiles.
    if (!command && good.seen.end === 'end' && good.seen.status >= 500) { await rest(1500); good = await once('fine', { patience: Math.max(patience, 60000) }); }
    const base = { url: request?.url ?? null, command, ai: ai.url, patience, good: { ...good.seen, words: words(good.seen.text ?? ''), calls: good.calls.length }, strange: good.strange, days: [], after: null, who: good.calls[0] ? whoIs(good.calls[0]) : null, door: good.calls[0]?.door.name ?? null, streams: good.calls.some((call) => call.streams), shaped: good.calls.some((call) => call.shaped), models: [...new Set(good.calls.map((call) => call.body.model ?? /models\/([^:]+)/.exec(call.path)?.[1]).filter(Boolean))] };
    if (good.seen.end === 'refused' || good.seen.end === 'patience' || !good.calls.length || (command ? good.seen.code !== 0 : good.seen.status >= 400 || good.seen.end === 'broken')) return { ...base, verdict: good.seen.end === 'refused' ? 'closed' : !good.calls.length && !(command && good.seen.code) ? 'elsewhere' : 'sick', log };
    base.sees = reached(base.good.words) > 0;
    const family = good.calls[0].door.family, list = DAYS.filter((day) => (!only || only.includes(day.key)) && !day.not?.includes(family) && !(command && day.page));
    let gone = false;
    for (const day of list) {
      onStep('day', day);
      let seen, calls;
      if (day.key === 'leaves') {
        // The person hangs up when the first words arrive. If the app does not stream, a second later.
        ai.today('leaves'); const already = (text) => reached(words(text)) >= 1; let timer; seen = await Promise.race([ask(request, { patience: 1500, leave: already }), new Promise((done) => { timer = setTimeout(done, 2000, { end: 'left', text: '' }); })]); clearTimeout(timer);
        calls = ai.calls; const until = Date.now() + 2500; while (Date.now() < until && calls.some((call) => call.left === null)) await rest(50);
      } else ({ seen, calls } = await once(day.key));
      const result = judge({ day: day.key, good: good.seen, seen, calls, command: Boolean(command) });
      // The connection broke. Was it only that, or did the whole app go down with it?
      if (!command && result.verdict === 'breaks' && !await alive(request.url)) Object.assign(result, { verdict: 'dies', fine: false });
      base.days.push(result); onDay(day, result);
      if (!command && result.verdict === 'waits') await ai.rest(day.key === 'silent' ? 300 : 2600);
      if (result.verdict === 'dies') { if (startWith) { await kill(app); await wake(); } else { gone = true; for (let i = 0; i < 20 && gone; i++) { await rest(500); gone = (await ask(request, { patience: 3000 })).end === 'refused'; } if (gone) break; } }
    }
    if (!command && !gone) { onStep('after'); const { seen, calls } = await once('fine', { patience: Math.max(patience, 60000) }); base.after = { well: seen.end === 'end' && seen.status < 400 && calls.length > 0 && reached(words(seen.text)) >= reached(base.good.words), status: seen.status, end: seen.end, calls: calls.length }; }
    const bad = base.days.filter((day) => day.fine === false), weak = base.days.filter((day) => day.fine !== false && (day.leak || day.calls > 4 || day.ms > 12000));
    return { ...base, gone, verdict: bad.length || (base.after && !base.after.well) || base.days.some(({ leak }) => ['key', 'code'].includes(leak)) ? 'fails' : weak.length ? 'nearly' : 'holds' };
  } finally { if (app) await kill(app); await ai.close(); }
}
