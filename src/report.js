import fs from 'node:fs';
import { DAYS, dayOf } from './days.js';
import { quote } from './judge.js';

export const REPOSITORY = 'https://github.com/saadjaime23-droid/what-if-the-ai-fails';
const seconds = (ms) => (ms < 9500 && Math.abs(ms / 1000 - Math.round(ms / 1000)) > 0.06 ? `${(ms / 1000).toFixed(1)} s` : `${Math.round(ms / 1000)} s`);
const span = (s) => (s === Infinity ? null : s < 90 ? `${s} seconds` : `${Math.round(s / 60)} minutes`);
const several = (n, one, many) => (n === 1 ? one : many.replace('#', n));

/** What happened, in a sentence. */
export function tell(day, { command, streams } = {}) {
  const { verdict, quote, status, reason, calls, late, ms } = day, after = ms > 2500 ? ` It took ${seconds(ms)}.` : '';
  switch (verdict) {
    case 'recovers': return calls > 1 ? 'It tried again, and nobody noticed.' : 'It answered.';
    case 'says': return (command ? 'It ended with an error.' : late ? (quote ? `Half of the answer, and then: “${quote}”` : 'Half of the answer came, and then it said that something went wrong.') : quote ? `It said so: “${quote}”` : `It said so, with status ${status}.`) + after;
    case 'breaks': return `The connection broke, and a page can notice that.${after}`;
    case 'waits': return calls > 1 && !['silent', 'stalls'].includes(day.day) ? `After ${seconds(ms)} it was still trying, and it said nothing.` : `After ${seconds(ms)} the person was still waiting.`;
    case 'half': return 'Half of the answer, and nothing says that there was more.';
    case 'hints': return `Half of the answer. The only sign is the word “${reason}”.`;
    case 'blank': return 'An empty answer, as if it were a good one.';
    case 'mute': return `An empty answer. The only sign is the word “${reason}”.`;
    case 'dies': return 'The whole app went down.';
    case 'stops': return 'It told the AI to stop writing.';
    case 'keeps': return streams === false ? 'The AI did the whole work for nobody.' : 'The AI wrote until the end, for nobody.';
    case 'early': return 'It answered before the person could leave.';
    case 'other': return `It said: “${quote}”. Is that enough for the person to know? I cannot tell.`;
    case 'nobody': return 'It did not ask the AI. Maybe it had the answer saved.';
    default: return `It answered${status ? ` with status ${status}` : ''}, as on a good day. I cannot see the words of the AI in there.`;
  }
}
/** Things that are wrong even on the days that end well. */
export function extras(day) {
  const list = [];
  if (day.leak === 'key') list.push('The person saw the end of your API key.');
  if (day.leak === 'provider') list.push('The person saw the message of the provider, with the number of your account.');
  if (day.leak === 'code') list.push('The person saw the insides of your code.');
  if (day.calls > 4) list.push(day.rounds > 1 && day.tries > 1 ? `One question made ${day.calls} calls: the library asks ${day.tries} times, and something above it repeats all that.` : `One question made ${day.calls} calls.`);
  if (day.ms > 12000 && ['says', 'breaks'].includes(day.verdict)) list.push('The person waited all that time to hear it.');
  if (day.day === 'busy' && ['says', 'breaks'].includes(day.verdict)) list.push('Asking again a second later would have worked.');
  return list;
}

/** What to do, from the most serious to the least: [{ key, title, text }]. */
export function advice({ days, after, who }) {
  const with_ = (...verdicts) => days.some((day) => verdicts.includes(day.verdict)), list = [], add = (key, title, text) => list.push({ key, title, text }), python = who?.python;
  if (with_('dies')) add('dies', 'Catch the errors of the AI', 'One question with a problem took the app away from everybody. In a stream, the errors come later, inside the loop that reads it: the try has to be around the loop too.');
  if (with_('waits')) {
    const rounds = Math.max(1, ...days.filter((day) => day.day === 'overloaded').map((day) => day.rounds ?? 1)), silent = who?.silent && span(who.silent * rounds), stalls = who?.stalls && span(who.stalls);
    const never = who?.silent === Infinity, alone = never ? `By itself, ${who.name} has no limit: after more than an hour it was still waiting.` : silent ? `By itself, ${who.name} waits about ${silent}${stalls && stalls !== silent ? `, and ${stalls} if the silence is in the middle` : ''}.` : who?.stalls ? `By itself, ${who.name} waits ${stalls} for each silence.` : 'Libraries wait many minutes.';
    add('waits', 'Decide how long is too long', `${alone} Nobody stays that long.${python ? '' : ' The timeout of a library usually ends with the first byte, so the silence in the middle needs its own alarm.'}`);
  }
  if (with_('half', 'hints', 'blank', 'mute')) add('ends', 'Look at how the answer ends', 'An answer is whole only when the AI says that it finished: stop, end_turn, STOP or response.completed. If it says anything else, or nothing, or there are no words, tell the person and offer to try again.');
  if (days.some((day) => day.leak)) add('leak', 'Keep the error for yourself', 'Write it in your log. To the person, say a sentence of your own.');
  if (days.some((day) => day.calls > 4) || days.some((day) => day.ms > 12000 && day.verdict === 'says')) add('insists', 'Let only one layer try again', 'When the AI is down, each try makes the person wait more, and some of them are charged. Leave one or two tries in the library, and none above it.');
  if (with_('keeps')) add('keeps', 'When the person leaves, stop the AI', python ? 'Close the stream when the person hangs up. If you do not, you pay for words that nobody reads.' : 'Give the signal of the request to the library. If you do not, you pay for words that nobody reads.');
  if (days.some((day) => day.day === 'busy' && ['says', 'breaks'].includes(day.verdict))) add('busy', 'Try again once', 'The most common failure of all lasts a second. The header retry-after says how long.');
  if (after && !after.well) add('after', 'It did not come back', `The AI was well again, and the app was not${after.status ? ` (status ${after.status})` : ''}. Something stayed broken after one of these days.`);
  return list;
}
export function cure(who) {
  if (!who?.cure) return null;
  const file = new URL(`../cures/${who.cure}`, import.meta.url); let code = null; try { code = fs.readFileSync(file, 'utf8'); } catch { /* Only the link. */ }
  return { name: who.name, file: who.cure, link: `${REPOSITORY}/blob/main/cures/${who.cure}`, code };
}

const plain = (text) => text.replace(/\x1b\[[0-9;]*m/g, '');
function wrap(text, width, indent = '') { const lines = []; let line = ''; for (const word of text.split(' ')) { if (line && plain(line).length + 1 + plain(word).length > width) { lines.push(line); line = word; } else line = line ? `${line} ${word}` : word; } lines.push(line); return lines.join(`\n${indent}`); }

export function terminal(found, { color = true, width = 88, code = false } = {}) {
  const paint = (n) => (text) => (color ? `\x1b[${n}m${text}\x1b[0m` : text), red = paint(31), green = paint(32), yellow = paint(33), dim = paint(2), bold = paint(1), room = Math.max(50, Math.min(width, 96) - 4), out = [''];
  const { days, who, command } = found, talks = who?.name ?? (who?.agent ? `a program that calls itself “${who.agent.slice(0, 40)}”` : 'a program that does not say its name');
  out.push(`  ${bold(command ?? found.url)}`, `  ${dim(wrap(`It talks to ${found.models.join(' and ') || found.door} with ${talks}${found.good.calls > 1 ? `. One question makes ${found.good.calls} calls` : ''}.`, room, '  '))}`, '');
  const bad = days.filter((day) => day.fine === false), known = days.filter((day) => day.fine !== null);
  const shows = days.some(({ leak }) => ['key', 'code'].includes(leak));
  out.push(bad.length ? `  ${red('✗')} ${bold(`${bad.length} of ${days.length} bad days fall on the person who asks`)}` : shows ? `  ${red('✗')} ${bold('The person always knows what is happening, and also sees your key or your code')}` : found.verdict === 'nearly' ? `  ${yellow('!')} ${bold('The person always knows what is happening. Look at the yellow lines')}` : `  ${green('✓')} ${bold(known.length ? 'It holds. On every bad day, the person knows what is happening' : 'It answers')}`, '');
  const wide = Math.max(...DAYS.map((day) => day.name.length)) + 2;
  for (const day of days) {
    const more = extras(day), mark = day.fine === false ? red('✗') : day.fine === null ? dim('?') : more.length ? yellow('!') : green('✓'), told = tell(day, found);
    out.push(`  ${mark} ${dayOf(day.day).name.padEnd(wide)}${wrap(day.fine === false ? told : dim(told), room - wide - 2, ' '.repeat(wide + 4)).split('\n').join('\n')}`);
    for (const each of more) out.push(`${' '.repeat(wide + 4)}${yellow(wrap(each, room - wide - 2, ' '.repeat(wide + 4)))}`);
  }
  if (found.gone) out.push('', `  ${wrap('The app did not come back, so I could not try the other days. Start it with something that wakes it up, or give me the command with --start.', room, '  ')}`);
  if (!found.sees) out.push('', `  ${dim(wrap('The words of the AI do not appear in what your app answers, so I can only judge the errors, the time and the calls.', room, '  '))}`);
  const list = advice(found);
  if (list.length) {
    out.push('', `  ${bold('What to do')}`);
    for (const { title, text } of list) out.push('', `  ${title}`, `  ${dim(wrap(text, room, '  '))}`);
    const whole = cure(who);
    if (whole) out.push('', `  ${bold('The cure')}`, `  ${wrap(`One file with all of it, for ${whole.name}, tried on each of these days:`, room, '  ')}`, `  ${whole.link}`, ...(code && whole.code ? ['', ...whole.code.trimEnd().split('\n').map((line) => `    ${yellow(line)}`)] : [`  ${dim('To see it here, add --cure.')}`]));
  }
  out.push('');
  return out.join('\n');
}

/** Why it could not begin. */
export function sorry(found) {
  const where = found.url ? new URL(found.url).host : null, lines = [];
  if (found.verdict === 'closed') lines.push(`Nobody answers at ${where}. Is your app on?`, '', 'Start it with the pretend AI in the place of the real one:', `  OPENAI_BASE_URL=${found.ai}/v1 npm run dev`, '', 'or let me start it:  --start "npm run dev"');
  else if (found.verdict === 'elsewhere') {
    lines.push(found.command ? 'The program ended and it never asked the pretend AI.' : `Your app answered${found.good.status ? ` (status ${found.good.status})` : ''}, and it never asked the pretend AI.`, ...(!found.command && found.good.status >= 400 && quote(found.good.text) ? [`It said: “${quote(found.good.text)}”`] : []), '');
    if (found.strange.length) lines.push(`It did ask for something that I do not know: ${[...new Set(found.strange)].slice(0, 3).join(', ')}.`, '');
    lines.push(`It is at ${found.ai}. Your app has to go there and not to the real one:`, `  OpenAI, LangChain, LiteLLM, Vercel AI SDK   OPENAI_BASE_URL=${found.ai}/v1`, `  Anthropic                                   ANTHROPIC_BASE_URL=${found.ai}`, `  Gemini                                      GOOGLE_GEMINI_BASE_URL=${found.ai}`, `  Ollama                                      OLLAMA_HOST=${found.ai}`, '', ...(found.command ? ['I already put those. If the address is written in your code, take it from there.'] : ['With --start "npm run dev" I start your app and put all of them.', 'If the address is written in your code (baseURL), change it there.']));
  } else lines.push(found.command ? `The program fails even when the AI is well (code ${found.good.code ?? 'none'}):` : found.good.end === 'patience' ? 'Your app did not answer, and the AI was well.' : `Your app fails even when the AI is well (status ${found.good.status ?? 'none'}):`, '', ...String(found.command ? found.good.all : found.good.text).trim().split('\n').slice(-12).map((line) => `  ${line.slice(0, 200)}`), ...(found.command ? [] : ['', 'Does it need a header (-H) or another body (--body)?']));
  return lines.join('\n');
}
export const json = (found) => JSON.stringify({ ...found, good: { status: found.good.status, ms: Math.round(found.good.ms), calls: found.good.calls }, who: found.who && { name: found.who.name, agent: found.who.agent }, days: found.days.map((day) => ({ ...day, ms: Math.round(day.ms), first: undefined, says: tell(day, found), also: extras(day) })), advice: advice(found), log: undefined }, null, 2);
