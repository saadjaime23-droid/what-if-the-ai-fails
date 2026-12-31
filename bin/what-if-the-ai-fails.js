#!/usr/bin/env node
import fs from 'node:fs';
import { DAYS, dayOf } from '../src/days.js';
import { investigate } from '../src/index.js';
import { json, sorry, terminal } from '../src/report.js';

const { version } = JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const HELP = `
  What do people see when the AI behind your app fails?

  what-if-the-ai-fails <address> [options]     an app that responds to requests
  what-if-the-ai-fails -- <command>            a program, a script or an agent

  It takes the place of the AI, breaks in ${DAYS.length} ways, one at a time, and looks at what your app does.

  --body '{"message":"hi"}'   What your app gets. - reads it from the keyboard or a pipe
  -H "Cookie: …"      A header
  --start "npm run dev"       Start the app, with the pretend AI in the place of the real one
  --port 4141         Where the pretend AI listens. With --start, any free one
  --host 127.0.0.1    0.0.0.0 if your app is in Docker (there, it is host.docker.internal)
  --patience 30       Seconds that a person would wait
  --only cut,silent   Only some days: ${DAYS.map(({ key }) => key).join(', ').replace(/(.{60}\S*) /, '$1\n                      ')}
  --cure              Print the whole cure for the library that you use
  --serve silent      Only be the pretend AI, on that day, until Ctrl+C. To look at your page by hand
  --json   --version   --help

  Examples
    what-if-the-ai-fails http://localhost:3000/api/chat --body '{"message":"hi"}' --start "npm run dev"
    what-if-the-ai-fails -- python my_agent.py

  If you start the app yourself, start it like this:
    OPENAI_BASE_URL=http://127.0.0.1:4141/v1 npm run dev      (or ANTHROPIC_BASE_URL, without the /v1)

  Exit code: 0 people always know what is happening, 1 they do not, or they see
  your key or your code, 2 it could not begin.
`;
const stop = (message) => { console.error(`\n  ${String(message).split('\n').join('\n  ')}\n`); process.exit(2); };
const words = process.argv.slice(2), dash = words.indexOf('--'), rest = dash < 0 ? [] : words.splice(dash).slice(1), headers = {}, plain = [], own = { port: null, host: '127.0.0.1', patience: 30 };
if ((!words.length && !rest.length) || words.includes('--help') || words.includes('-h')) { console.log(HELP); process.exit(words.length ? 0 : 2); }
if (words.includes('--version')) { console.log(version); process.exit(0); }
for (let i = 0; i < words.length; i++) {
  const [name, inline] = /^--\w+=/.test(words[i]) ? [words[i].slice(0, words[i].indexOf('=')), words[i].slice(words[i].indexOf('=') + 1)] : [words[i]], value = () => inline ?? words[++i] ?? stop(`${name} needs something after it.`);
  if (name === '--body' || name === '-d' || name === '--data') own.body = value(); else if (name === '--start') own.start = value(); else if (name === '--host') own.host = value();
  else if (name === '--port') own.port = Number(value()); else if (name === '--patience') own.patience = Number(value()); else if (name === '--only') own.only = value().split(',').map((each) => each.trim()).filter(Boolean);
  else if (name === '-X' || name === '--request') own.method = value().toUpperCase(); else if (name === '--serve') own.serve = value(); else if (name === '--cure') own.cure = true; else if (name === '--json') own.json = true;
  else if (name === '-H' || name === '--header') { const header = value(), at = header.indexOf(':'); if (at < 1) stop(`"${header}" is not a header.`); headers[header.slice(0, at).trim()] = header.slice(at + 1).trim(); }
  else if (name.startsWith('-')) stop(`I do not know ${name}. Try --help.`); else plain.push(name);
}
if (!(own.patience > 0)) stop('--patience needs a number of seconds.');
if (own.port !== null && !(Number.isInteger(own.port) && own.port >= 0 && own.port < 65536)) stop('--port needs a whole number.');
if (own.only && !own.only.length) stop(`--only needs at least one day: ${DAYS.map(({ key }) => key).join(', ')}.`);
if (own.start && rest.length) stop('--start is for an app that answers at an address. After -- goes a program that ends by itself. Use only one of the two.');
// When we give the address to the app ourselves, any free port will do.
const port = own.port ?? (own.start || rest.length ? 0 : 4141);
for (const each of [...(own.only ?? []), ...(own.serve && own.serve !== 'fine' ? [own.serve] : [])]) if (!dayOf(each)) stop(`There is no day called "${each}". They are: ${DAYS.map(({ key }) => key).join(', ')}.`);
const live = process.stderr.isTTY && !own.json, color = process.stdout.isTTY ? !process.env.NO_COLOR : Boolean(process.env.FORCE_COLOR && process.env.FORCE_COLOR !== '0');
const taken = (error) => (error.code === 'EADDRINUSE' ? `Something is already using port ${port}. Choose another one with --port, and tell your app.` : null);

if (own.serve) {
  const { open } = await import('../src/ai.js');
  try { const ai = await open({ port, host: own.host }); ai.today(own.serve, 40, true); console.log(`\n  ${own.serve === 'fine' ? 'A good day' : dayOf(own.serve).what}\n  The pretend AI is at ${ai.url}\n\n  OPENAI_BASE_URL=${ai.url}/v1\n  ANTHROPIC_BASE_URL=${ai.url}\n  GOOGLE_GEMINI_BASE_URL=${ai.url}\n  OLLAMA_HOST=${ai.url}\n\n  Ctrl+C ends it.\n`); } catch (error) { stop(taken(error) ?? error.message); }
} else {
  let request = null, command = null;
  // One word with spaces is already a line for the shell. Several words are put together again.
  if (rest.length) command = rest.length === 1 ? rest[0] : rest.map((word) => (/^[\w@%+=:,./\\-]+$/.test(word) ? word : process.platform === 'win32' ? `"${word.replace(/"/g, '\\"')}"` : `'${word.replace(/'/g, `'\\''`)}'`)).join(' ');
  else {
    const [where] = plain; if (!where) stop('Which app? Try --help.');
    const url = /^https?:\/\//.test(where) ? where : `http://${where}`; try { new URL(url); } catch { stop(`"${where}" is not an address.`); }
    if (own.body === '-') own.body = fs.readFileSync(0, 'utf8');
    request = { url, headers, method: own.method ?? (own.body === undefined ? 'GET' : 'POST'), body: own.body ?? null };
  }
  let label = '', begin = Date.now(), ticker = null; const draw = () => process.stderr.write(`\r\x1b[2K  ${label} ${Math.round((Date.now() - begin) / 1000)} s`), quiet = () => { clearInterval(ticker); if (live) process.stderr.write('\r\x1b[2K'); };
  try {
    const found = await investigate({ request, command, startWith: own.start ?? null, port, host: own.host, patience: own.patience * 1000, only: own.only }, { onStep: (step, day) => { if (!live) return; label = { start: 'Starting your app', good: 'A good day, to see how it answers', after: 'Seeing if everything is well again' }[step] ?? day.name; begin = Date.now(); clearInterval(ticker); ticker = setInterval(draw, 250); draw(); } });
    quiet();
    if (['closed', 'elsewhere', 'sick'].includes(found.verdict)) { if (own.json) { console.log(JSON.stringify({ verdict: found.verdict, says: sorry(found) }, null, 2)); process.exit(2); } stop(sorry(found) + (own.start && found.log ? `\n\nWhat your app wrote:\n${found.log.trim().split('\n').slice(-8).map((line) => `  ${line.slice(0, 200)}`).join('\n')}` : '')); }
    console.log(own.json ? json(found) : terminal(found, { color, width: process.stdout.columns ?? 88, code: own.cure }));
    process.exit(found.verdict === 'fails' ? 1 : 0);
  } catch (error) { quiet(); stop((taken(error) ?? error.message) + (error.log ? `\n\n${error.log.trim().split('\n').slice(-12).join('\n')}` : '')); }
}
