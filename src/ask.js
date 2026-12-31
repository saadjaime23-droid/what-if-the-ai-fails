// Asks your app, as a person would, and writes down what comes back and how it ends.
import http from 'node:http';
import https from 'node:https';
import zlib from 'node:zlib';

/** options.leave: hang up when these words arrive (a function of the text so far). Never throws because of the app: `end` says how it finished. */
export function ask({ url, method = 'POST', headers = {}, body = null }, { patience = 30000, leave = null } = {}) {
  return new Promise((done) => {
    const start = performance.now(), target = new URL(url), pieces = [], seen = { status: null, headers: {}, first: null, end: null, error: null };
    let finished = false, timer = null, answer = null;
    const finish = (end, error = null) => { if (finished) return; finished = true; clearTimeout(timer); const raw = Buffer.concat(pieces); done({ ...seen, end, error, text: decode(raw, seen.headers['content-encoding']), ms: performance.now() - start }); if (end !== 'end') { answer?.destroy(); request.destroy(); } };
    const names = new Set(Object.keys(headers).map((name) => name.toLowerCase()));
    const request = (target.protocol === 'https:' ? https : http).request(target, { method, agent: false, headers: { Accept: '*/*', ...(body !== null && !names.has('content-type') && { 'Content-Type': 'application/json' }), ...(body !== null && { 'Content-Length': Buffer.byteLength(body) }), ...headers } }, (response) => {
      answer = response; Object.assign(seen, { status: response.statusCode, headers: response.headers });
      response.on('data', (piece) => { seen.first ??= performance.now() - start; pieces.push(piece); if (leave?.(decode(Buffer.concat(pieces), response.headers['content-encoding']))) finish('left'); });
      response.on('end', () => finish(response.complete ? 'end' : 'broken')); response.on('error', (error) => finish('broken', error)); response.on('close', () => finish('broken'));
    });
    request.on('error', (error) => finish(seen.status === null ? 'refused' : 'broken', error));
    timer = setTimeout(() => finish(leave ? 'left' : 'patience'), patience);
    request.end(body ?? undefined);
  });
}

function decode(raw, encoding) {
  const flush = { finishFlush: zlib.constants.Z_SYNC_FLUSH };
  try { if (/gzip/.test(encoding)) return zlib.gunzipSync(raw, flush).toString('utf8'); if (/br/.test(encoding)) return zlib.brotliDecompressSync(raw, { finishFlush: zlib.constants.BROTLI_OPERATION_FLUSH }).toString('utf8'); if (/deflate/.test(encoding)) return zlib.inflateSync(raw, flush).toString('utf8'); } catch { /* It came broken. */ }
  return raw.toString('utf8');
}

const PIECES = [(json) => json.choices?.[0]?.delta?.content, (json) => json.choices?.[0]?.message?.content, (json) => json.choices?.[0]?.text, (json) => json.delta?.text, (json) => json.delta, (json) => json.message?.content, (json) => json.textDelta, (json) => json.response, (json) => json.content, (json) => json.text, (json) => json.token, (json) => json.answer, (json) => json.output, (json) => json.candidates?.[0]?.content?.parts?.[0]?.text];

/** What a person would read: the words of a stream, put together. Whatever is not a stream stays as it is. */
export function words(text) {
  const lines = String(text).split(/\r?\n/), filled = lines.filter((each) => each.trim());
  const sse = filled.some((each) => /^data:/.test(each)), vercel = filled.length > 1 && filled.every((each) => /^\w:/.test(each));
  const many = filled.length > 1 && filled.every((each) => /^\s*\{.*\}\s*$/.test(each));
  if (!sse && !vercel && !many) return text;
  return filled.map((each) => {
    if (sse && !/^data:/.test(each)) return '';
    const part = sse ? each.slice(5).replace(/^ /, '') : vercel ? each.slice(2) : each;
    if (part === '[DONE]') return '';
    try { const json = JSON.parse(part); if (typeof json === 'string') return json; for (const look of PIECES) { const piece = look(json ?? {}); if (typeof piece === 'string') return piece; } return ''; } catch { return part; }
  }).join('');
}
