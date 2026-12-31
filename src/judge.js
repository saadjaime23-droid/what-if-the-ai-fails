// What reached the person, in one word, and why.
import { KEY, MARKS, SECRET, TEXT, reached } from './words.js';
import { words } from './ask.js';
import { insistence } from './people.js';

const TROUBLE = /error|fail|wrong|sorry|try again|unavailable|unable|could ?n[o']?t|cannot|can't|problem|busy|overload|too many|timed? ?out|later|not whole|disculpa|lo siento|intent[ae]|fall[oó]|no disponible|no pud|erreur|désolé|fehler|leider|erro\b|desculpe/i;
const REASON = /\b(length|max_tokens|max_output_tokens|incomplete|content[_-]filter|refusal|safety|interrupted)\b/i;
// Inside of a JSON, the end of a line is a \ and an n.
const CODE = /(?:\n|\\n)\s+at .{1,200}:\d+:\d+|Traceback \(most recent call last\)|File \\?"[^"\n]+", line \d+|node_modules[\\/]|site-packages[\\/]/;
const letters = (text) => String(text).toLowerCase().match(/[\p{L}_]{3,}/gu) ?? [];
const OWN = new Set(letters(TEXT));

/** What this answer says that a good one does not. */
function news(text, good) { const known = new Set(letters(good)); return letters(text).filter((each) => !known.has(each) && !OWN.has(each)); }
const tidy = (said) => { const line = said.replace(/<(style|script)[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim(); return line.length > 110 ? `${line.slice(0, 107)}…` : line; };
/** The sentence that a person would read: the one that speaks of trouble, if there is one. */
export function quote(text) {
  const found = [], look = (value) => { if (typeof value === 'string') { if (/\s/.test(value.trim()) && !MARKS.some((mark) => value.toLowerCase().includes(mark))) found.push(value); } else if (value && typeof value === 'object') Object.values(value).forEach(look); };
  for (const line of [text, ...String(text).split(/\r?\n/)]) { try { look(JSON.parse(line.replace(/^(data:|\w:)\s*/, ''))); } catch { /* It is not JSON. */ } }
  const said = found.find((each) => TROUBLE.test(each)) ?? found[0];
  if (said) return tidy(said);
  const bare = tidy(words(text)); return /^[[{]/.test(bare) || MARKS.some((mark) => bare.toLowerCase().includes(mark)) ? '' : bare;
}

/**
 * day: which one. good: what the app did on a good day. seen: what it did today, { status, end, text, code, ms }. calls: what the AI got.
 * Returns { verdict, fine, share, quote, status, leak, … }: `fine` is true, false, or null when it cannot be known.
 */
export function judge({ day, good, seen, calls, command }) {
  const text = seen.text ?? '', whole = reached(words(good.text)), share = reached(words(text)), base = { day, ms: seen.ms, first: seen.first ?? null, status: seen.status ?? null, code: seen.code ?? null, share, of: whole || MARKS.length, ...insistence(calls), leak: null, quote: null, reason: null };
  const out = (verdict, fine, more = {}) => ({ ...base, verdict, fine, ...more });
  if (!command) {
    if (text.includes(KEY)) base.leak = 'key'; else if (CODE.test(text)) base.leak = 'code'; else if (text.includes(SECRET)) base.leak = 'provider';
  }
  if (!command && seen.end === 'refused') return out('dies', false);
  if (!calls.length) return out('nobody', null);
  if (day === 'leaves') {
    // An app can call the AI several times. What counts is the call that was open when the person left.
    if (seen.end !== 'left') return out('early', null);
    const stopped = calls.some((call) => call.left !== null && (call.streams ? call.sent < call.of - 3 : true));
    return stopped ? out('stops', true) : out('keeps', false);
  }
  if (seen.end === 'patience') return out('waits', false);
  if (command && (seen.code !== 0 || seen.end === 'refused')) return out('says', true, { quote: null });
  if (!command && seen.status >= 400) return out('says', true, { quote: quote(text) || null });
  if (!command && seen.end === 'broken') return out('breaks', true);
  if (whole && share >= whole) return out('recovers', true);
  const fresh = news(text, good.text).join(' '), trouble = TROUBLE.test(fresh) || TROUBLE.test(news(words(text), good.text).join(' ')) || (fresh && TROUBLE.test(quote(text)) && !TROUBLE.test(quote(good.text)));
  if (trouble) return out('says', true, { quote: quote(text) || null, late: share > 0 });
  const reason = REASON.exec(text)?.[1]; base.reason = reason && !new RegExp(`\\b${reason}\\b`, 'i').test(good.text) ? reason : null;
  if (share) return out(base.reason ? 'hints' : 'half', false);
  if (!whole) return out('unclear', null, { quote: quote(text) || null });
  // It said something of its own, with words that are not of the AI.
  const own = news(words(text), good.text).filter((each) => !REASON.test(each));
  if (own.length >= 2 && quote(text)) return out('other', null, { quote: quote(text) });
  return out(base.reason ? 'mute' : 'blank', false);
}
