// What the pretend AI says when all is well. Ten words that nobody else would say mark the way, so that anybody can see how much of it arrived.
export const MARKS = ['marigold', 'lighthouse', 'lamp', 'weather', 'compass', 'boats', 'stairs', 'candle', 'harbor', 'lantern'];
export const TEXT = 'Marigold was the name of the cat. She lived in a lighthouse with an old man who cleaned the lamp every morning and wrote down the weather in a blue book. At noon he took his compass and counted the boats, one by one, until all of them were home. At night he went up the stairs with a candle, looked at the harbor for a while, and lit the lantern.';
export const PIECES = TEXT.match(/\S+\s*/g);
export const HALF = PIECES.slice(0, PIECES.findIndex((piece) => piece.startsWith('compass')) + 1);
/** In every complaint of the pretend AI. Nobody who uses an app should ever see them. */
export const SECRET = 'YOURACCOUNT', KEY = '****YOURKEY';

/** How much of the answer is in there: the last mark that arrived, from 0 to 10. */
export function reached(text) {
  const low = String(text).toLowerCase(); let last = 0;
  MARKS.forEach((mark, i) => { if (low.includes(mark)) last = i + 1; });
  return last;
}

const pick = (schema, root) => { let here = schema; for (let i = 0; here?.$ref && i < 20; i++) here = here.$ref.replace(/^#\//, '').split('/').filter(Boolean).reduce((at, step) => at?.[decodeURIComponent(step).replace(/~1/g, '/').replace(/~0/g, '~')], root); return here ?? {}; };
/** The smallest thing that satisfies a JSON schema. */
export function fill(schema, root = schema, depth = 0) {
  const s = pick(schema, root);
  if (s === true || depth > 12) return null;
  if ('const' in s) return s.const;
  if (s.enum) return s.enum.find((each) => each !== null) ?? null;
  const options = s.anyOf ?? s.oneOf;
  if (options) return fill(options.find((each) => pick(each, root).type !== 'null') ?? options[0], root, depth + 1);
  if (s.allOf) return Object.assign({}, ...s.allOf.map((each) => fill(each, root, depth + 1)));
  const type = String(Array.isArray(s.type) ? s.type.find((each) => each !== 'null') : s.type ?? (s.properties ? 'object' : s.items ? 'array' : 'string')).toLowerCase();
  if (type === 'object') return Object.fromEntries(Object.entries(s.properties ?? {}).map(([name, each]) => [name, fill(each, root, depth + 1)]));
  if (type === 'array') return s.maxItems === 0 ? [] : Array.from({ length: Math.max(1, Math.min(s.minItems ?? 1, 20)) }, () => fill(s.prefixItems?.[0] ?? s.items ?? {}, root, depth + 1));
  if (type === 'integer' || type === 'number') { const low = s.minimum ?? (s.exclusiveMinimum !== undefined ? s.exclusiveMinimum + 1 : 1); return s.maximum !== undefined ? Math.min(low, s.maximum) : low; }
  if (type === 'boolean') return true;
  if (type === 'null') return null;
  const shapes = { 'date-time': '2027-01-01T00:00:00Z', date: '2027-01-01', time: '00:00:00Z', email: 'cat@example.com', uri: 'https://example.com', url: 'https://example.com', uuid: '00000000-0000-4000-8000-000000004141' };
  return (shapes[s.format] ?? 'marigold and lantern').slice(0, s.maxLength ?? 1000);
}
